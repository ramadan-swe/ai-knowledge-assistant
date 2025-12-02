"""
Unit tests for retrieval service.
"""
import pytest
from unittest.mock import Mock, patch, MagicMock
from app.services import retrieval
from app.models.chat import ChatHistory, Prompt


class TestAskQuestion:
    """Tests for ask_question function."""
    
    def test_creates_pending_prompt_new_chat(self, db_session, test_user):
        """Test that ask_question creates a pending prompt for a new chat."""
        result = retrieval.ask_question(
            db=db_session,
            question="What is AI?",
            user_id=test_user.id,
            chat_history_id=None
        )
        
        assert result["status"] == "pending"
        assert result["answer"] is None
        assert result["sources"] is None
        assert result["chat_history_id"] is not None
        assert result["prompt_id"] is not None
        
        # Verify database records
        chat = db_session.query(ChatHistory).filter_by(id=result["chat_history_id"]).first()
        assert chat is not None
        assert chat.title == "What is AI?"
        
        prompt = db_session.query(Prompt).filter_by(id=result["prompt_id"]).first()
        assert prompt is not None
        assert prompt.question == "What is AI?"
        assert prompt.status == "pending"
        assert prompt.answer is None
    
    def test_creates_pending_prompt_existing_chat(self, db_session, test_user, test_chat):
        """Test that ask_question creates a pending prompt for an existing chat."""
        result = retrieval.ask_question(
            db=db_session,
            question="Follow-up question?",
            user_id=test_user.id,
            chat_history_id=test_chat.id
        )
        
        assert result["status"] == "pending"
        assert result["chat_history_id"] == test_chat.id
        assert result["prompt_id"] is not None
        
        # Verify prompt was added to existing chat
        prompt = db_session.query(Prompt).filter_by(id=result["prompt_id"]).first()
        assert prompt.chat_history_id == test_chat.id
    
    def test_truncates_long_title(self, db_session, test_user):
        """Test that long questions are truncated for chat title."""
        long_question = "A" * 100
        result = retrieval.ask_question(
            db=db_session,
            question=long_question,
            user_id=test_user.id,
            chat_history_id=None
        )
        
        chat = db_session.query(ChatHistory).filter_by(id=result["chat_history_id"]).first()
        assert len(chat.title) == 52  # 50 chars + '..'
        assert chat.title.endswith('..')


class TestGenerateAnswerWithRetry:
    """Tests for _generate_answer_with_retry function."""
    
    @patch('app.services.retrieval.Chroma')
    @patch('app.services.retrieval.OpenAIEmbeddings')
    @patch('app.services.retrieval.RetrievalQA')
    def test_successful_generation(self, mock_qa, mock_embeddings, mock_chroma):
        """Test successful answer generation with mocked dependencies."""
        # Mock the QA chain
        mock_qa_instance = MagicMock()
        mock_qa.from_chain_type.return_value = mock_qa_instance
        mock_qa_instance.invoke.return_value = {
            "result": "This is a test answer",
            "source_documents": []
        }
        
        # Mock embeddings
        mock_embeddings.return_value = MagicMock()
        
        # Mock vector store
        mock_chroma.return_value = MagicMock()
        
        answer, sources = retrieval._generate_answer_with_retry(
            user_id=1,
            question="What is AI?"
        )
        
        assert answer == "This is a test answer"
        assert sources == []
    
    @patch('app.services.retrieval.Chroma')
    @patch('app.services.retrieval.OpenAIEmbeddings')
    @patch('app.services.retrieval.RetrievalQA')
    def test_filters_no_context_marker(self, mock_qa, mock_embeddings, mock_chroma):
        """Test that [NO_CONTEXT] marker is removed from answer."""
        mock_qa_instance = MagicMock()
        mock_qa.from_chain_type.return_value = mock_qa_instance
        mock_qa_instance.invoke.return_value = {
            "result": "[NO_CONTEXT] I don't have information about that.",
            "source_documents": [MagicMock()]
        }
        
        mock_embeddings.return_value = MagicMock()
        mock_chroma.return_value = MagicMock()
        
        answer, sources = retrieval._generate_answer_with_retry(
            user_id=1,
            question="Unknown topic?"
        )
        
        assert "[NO_CONTEXT]" not in answer
        assert answer == "I don't have information about that."
        assert sources == []  # Sources should be empty when no context
    
    @patch('app.services.retrieval.Chroma')
    @patch('app.services.retrieval.OpenAIEmbeddings')
    @patch('app.services.retrieval.RetrievalQA')
    def test_retry_on_failure(self, mock_qa, mock_embeddings, mock_chroma):
        """Test that function retries on failure."""
        mock_qa_instance = MagicMock()
        mock_qa.from_chain_type.return_value = mock_qa_instance
        
        # Fail twice, then succeed
        mock_qa_instance.invoke.side_effect = [
            Exception("Network error"),
            Exception("Timeout"),
            {
                "result": "Success after retries",
                "source_documents": []
            }
        ]
        
        mock_embeddings.return_value = MagicMock()
        mock_chroma.return_value = MagicMock()
        
        answer, sources = retrieval._generate_answer_with_retry(
            user_id=1,
            question="Test retry?"
        )
        
        assert answer == "Success after retries"
        assert mock_qa_instance.invoke.call_count == 3


class TestProcessQuestionBackground:
    """Tests for process_question_background function."""
    
    @patch('app.services.retrieval.SessionLocal')
    @patch('app.services.retrieval._generate_answer_with_retry')
    def test_updates_prompt_on_success(self, mock_generate, mock_session_local, db_session, test_user, test_chat):
        """Test that background processing updates prompt on success."""
        # Mock SessionLocal to return our test session
        mock_session_local.return_value = db_session
        
        # Create a pending prompt
        prompt = Prompt(
            chat_history_id=test_chat.id,
            question="Test question?",
            status="pending"
        )
        db_session.add(prompt)
        db_session.commit()
        db_session.refresh(prompt)
        prompt_id = prompt.id
        
        # Mock successful generation
        mock_generate.return_value = ("Test answer", [{"text": "source", "metadata": {}}])
        
        # Process in background
        retrieval.process_question_background(
            prompt_id=prompt_id,
            user_id=test_user.id,
            question="Test question?"
        )
        
        # Verify prompt was updated - query fresh from DB
        updated_prompt = db_session.query(Prompt).filter_by(id=prompt_id).first()
        assert updated_prompt.status == "completed"
        assert updated_prompt.answer == "Test answer"
        assert updated_prompt.error is None
    
    @patch('app.services.retrieval.SessionLocal')
    @patch('app.services.retrieval._generate_answer_with_retry')
    def test_updates_prompt_on_failure(self, mock_generate, mock_session_local, db_session, test_user, test_chat):
        """Test that background processing updates prompt on failure."""
        # Mock SessionLocal to return our test session
        mock_session_local.return_value = db_session
        
        # Create a pending prompt
        prompt = Prompt(
            chat_history_id=test_chat.id,
            question="Test question?",
            status="pending"
        )
        db_session.add(prompt)
        db_session.commit()
        db_session.refresh(prompt)
        prompt_id = prompt.id
        
        # Mock failure
        mock_generate.side_effect = Exception("LLM API error")
        
        # Process in background
        retrieval.process_question_background(
            prompt_id=prompt_id,
            user_id=test_user.id,
            question="Test question?"
        )
        
        # Verify prompt was updated with error - query fresh from DB
        updated_prompt = db_session.query(Prompt).filter_by(id=prompt_id).first()
        assert updated_prompt.status == "failed"
        assert updated_prompt.error == "LLM API error"
    
    def test_handles_nonexistent_prompt(self, db_session, test_user):
        """Test that function handles non-existent prompt gracefully."""
        # Should not raise an exception
        retrieval.process_question_background(
            prompt_id=99999,
            user_id=test_user.id,
            question="Test question?"
        )
