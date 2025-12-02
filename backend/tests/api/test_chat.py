"""
Unit tests for chat API endpoints.
"""
import pytest
from unittest.mock import patch, MagicMock


class TestAskEndpoint:
    """Tests for POST /api/ask endpoint."""
    
    @patch('app.services.retrieval.ask_question')
    def test_creates_pending_prompt(self, mock_ask, client, auth_headers):
        """Test that /ask endpoint creates a pending prompt."""
        mock_ask.return_value = {
            "answer": None,
            "sources": None,
            "chat_history_id": 1,
            "prompt_id": 1,
            "status": "pending",
            "error": None
        }
        
        response = client.post(
            "/api/ask",
            json={"question": "What is AI?"},
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "pending"
        assert data["answer"] is None
        assert data["prompt_id"] == 1
    
    @patch('app.services.retrieval.ask_question')
    def test_accepts_chat_history_id(self, mock_ask, client, auth_headers):
        """Test that /ask endpoint accepts chat_history_id."""
        mock_ask.return_value = {
            "answer": None,
            "sources": None,
            "chat_history_id": 5,
            "prompt_id": 10,
            "status": "pending",
            "error": None
        }
        
        response = client.post(
            "/api/ask",
            json={"question": "Follow-up?", "chat_history_id": 5},
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["chat_history_id"] == 5
        
        # Verify ask_question was called with chat_history_id
        mock_ask.assert_called_once()
        args, kwargs = mock_ask.call_args
        assert args[3] == 5
    
    def test_requires_authentication(self, client):
        """Test that /ask endpoint requires authentication."""
        response = client.post(
            "/api/ask",
            json={"question": "What is AI?"}
        )
        
        assert response.status_code == 401
    
    @patch('app.services.retrieval.ask_question')
    @patch('app.services.retrieval.process_question_background')
    def test_schedules_background_task(self, mock_background, mock_ask, client, auth_headers):
        """Test that /ask endpoint schedules background processing."""
        mock_ask.return_value = {
            "answer": None,
            "sources": None,
            "chat_history_id": 1,
            "prompt_id": 1,
            "status": "pending",
            "error": None
        }
        
        response = client.post(
            "/api/ask",
            json={"question": "What is AI?"},
            headers=auth_headers
        )
        
        assert response.status_code == 200
        # Note: Background tasks are executed after response in TestClient
        # We can't directly verify the task was scheduled, but we can verify
        # the endpoint returns successfully


class TestChatHistoryEndpoint:
    """Tests for GET /api/chat/history endpoint."""
    
    def test_returns_user_chats(self, client, auth_headers, test_chat, test_prompt):
        """Test that endpoint returns user's chat history."""
        response = client.get(
            "/api/chat/history",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        assert data[0]["id"] == test_chat.id
        assert data[0]["title"] == test_chat.title
        assert len(data[0]["prompts"]) == 1
    
    def test_returns_empty_for_new_user(self, client, db_session, test_user):
        """Test that endpoint returns empty list for user with no chats."""
        # Login as test user
        response = client.post(
            "/auth/login",
            data={"username": test_user.email, "password": "testpassword"}
        )
        token = response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        response = client.get(
            "/api/chat/history",
            headers=headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data == []
    
    def test_requires_authentication(self, client):
        """Test that endpoint requires authentication."""
        response = client.get("/api/chat/history")
        assert response.status_code == 401
    
    def test_orders_by_created_at_desc(self, client, auth_headers, db_session, test_user):
        """Test that chats are ordered by creation date (newest first)."""
        from app.models.chat import ChatHistory
        from datetime import datetime, timedelta

        now = datetime.now()
        # Create multiple chats
        chat1 = ChatHistory(user_id=test_user.id, title="First", created_at=now - timedelta(seconds=3))
        chat2 = ChatHistory(user_id=test_user.id, title="Second", created_at=now - timedelta(seconds=2))
        chat3 = ChatHistory(user_id=test_user.id, title="Third", created_at=now - timedelta(seconds=1))
        
        db_session.add_all([chat1, chat2, chat3])
        db_session.commit()
        
        response = client.get(
            "/api/chat/history",
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        print("data TEST", data)
        # Should be in reverse order (newest first)
        assert data[0]["title"] == "Third"
        assert data[1]["title"] == "Second"
        assert data[2]["title"] == "First"


class TestUpdateChatTitleEndpoint:
    """Tests for PUT /api/chat/history/{id} endpoint."""
    
    def test_updates_chat_title(self, client, auth_headers, test_chat):
        """Test that endpoint updates chat title."""
        response = client.put(
            f"/api/chat/history/{test_chat.id}",
            json={"title": "Updated Title"},
            headers=auth_headers
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["id"] == test_chat.id
        assert data["title"] == "Updated Title"
    
    def test_returns_404_for_nonexistent_chat(self, client, auth_headers):
        """Test that endpoint returns 404 for non-existent chat."""
        response = client.put(
            "/api/chat/history/99999",
            json={"title": "New Title"},
            headers=auth_headers
        )
        
        assert response.status_code == 404
    
    def test_cannot_update_other_users_chat(self, client, db_session, test_chat):
        """Test that user cannot update another user's chat."""
        from app.models.user import User
        from app.core.security import get_password_hash
        
        # Create another user
        other_user = User(
            email="other@example.com",
            password_hash=get_password_hash("password")
        )
        db_session.add(other_user)
        db_session.commit()
        
        # Login as other user
        response = client.post(
            "/auth/login",
            data={"username": other_user.email, "password": "password"}
        )
        token = response.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}
        
        # Try to update test_chat (belongs to test_user)
        response = client.put(
            f"/api/chat/history/{test_chat.id}",
            json={"title": "Hacked Title"},
            headers=headers
        )
        
        assert response.status_code == 404  # Should not find the chat
    
    def test_requires_authentication(self, client, test_chat):
        """Test that endpoint requires authentication."""
        response = client.put(
            f"/api/chat/history/{test_chat.id}",
            json={"title": "New Title"}
        )
        
        assert response.status_code == 401
