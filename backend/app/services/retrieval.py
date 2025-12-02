from sqlalchemy.orm import Session
from langchain_aws import ChatBedrockConverse
from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import Chroma
from langchain.chains import RetrievalQA
from langchain.prompts import PromptTemplate
from tenacity import retry, stop_after_attempt, wait_exponential
from app.core.config import settings
from app.models.chat import ChatHistory, Prompt
from app.core.database import SessionLocal

def ask_question(
    db: Session,
    question: str,
    user_id: int,
    chat_history_id: int = None
):
    """
    Creates a pending prompt and returns immediately.
    The actual processing happens in the background.
    """
    # Handle Chat History
    if not chat_history_id:
        # Create new chat history
        title = (question[:50] + '..') if len(question) > 50 else question
        new_chat = ChatHistory(
            user_id=user_id,
            title=title
        )
        db.add(new_chat)
        db.commit()
        db.refresh(new_chat)
        chat_history_id = new_chat.id
    
    # Create Prompt with pending status
    prompt = Prompt(
        chat_history_id=chat_history_id,
        question=question,
        status="pending"
    )
    db.add(prompt)
    db.commit()
    db.refresh(prompt)
    
    return {
        "answer": None,
        "sources": None,
        "chat_history_id": chat_history_id,
        "prompt_id": prompt.id,
        "status": "pending",
        "error": None
    }

@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=2, max=10)
)
def _generate_answer_with_retry(user_id: int, question: str):
    """
    Internal function with retry logic for LLM/retrieval operations.
    """
    # Embeddings
    if settings.OPENAI_API_KEY:
        embeddings = OpenAIEmbeddings(
            model="text-embedding-3-small",
            openai_api_key=settings.OPENAI_API_KEY
        )
    elif settings.AWS_ACCESS_KEY_ID and settings.AWS_SECRET_ACCESS_KEY:
        from langchain_aws import BedrockEmbeddings
        embeddings = BedrockEmbeddings(
            region_name=settings.AWS_REGION,
            model_id="amazon.titan-embed-text-v2:0"
        )
    else:
        from langchain_community.embeddings import FakeEmbeddings
        embeddings = FakeEmbeddings(size=1536)

    vector_store = Chroma(
        persist_directory="/chroma/data",
        embedding_function=embeddings,
        collection_name=f"user_{user_id}"
    )
    
    retriever = vector_store.as_retriever(
        search_type="similarity_score_threshold",
        search_kwargs={"k": 4, "score_threshold": 0.4}
    )
    
    # LLM
    if settings.AWS_ACCESS_KEY_ID and settings.AWS_SECRET_ACCESS_KEY:
        llm = ChatBedrockConverse(
            model="amazon.nova-micro-v1:0",
            region_name=settings.AWS_REGION,
            temperature=0,
            max_tokens=512
        )
    else:
        from langchain_community.llms import FakeListLLM
        llm = FakeListLLM(responses=[
            "I am a mock AI assistant. I found some information in your documents. (Mock Response)"
        ])
    
    template = """SYSTEM:
    You are a helpful AI assistant. Use ONLY the provided context to answer questions.

    LANGUAGE RULES:
    1. Respond in English unless the user explicitly asks their question in another language.
    2. If asked to switch languages, reply in and continue in that language.
    3. Greetings or simple conversation should be answered politely in English.

    CONTEXT RULES:
    4. Only use information from the context. Do NOT use outside knowledge.
    5. If the context does not contain the answer, say: "I'm sorry, but I don't have that information in the provided context."
    6. Do not guess or infer details not present in the context.

    CONTEXT:
    {context}

    QUESTION:
    {question}

    ANSWER:"""
    
    QA_CHAIN_PROMPT = PromptTemplate.from_template(template)
    
    qa_chain = RetrievalQA.from_chain_type(
        llm,
        retriever=retriever,
        chain_type_kwargs={"prompt": QA_CHAIN_PROMPT},
        return_source_documents=True
    )
    
    result = qa_chain.invoke({"query": question})
    
    answer = result["result"]
    source_docs = result["source_documents"]

    # If the model says it doesn't know, don't return sources
    if "[NO_CONTEXT]" in answer:
        answer = answer.replace("[NO_CONTEXT]", "").strip()
        source_docs = []
    elif "don't know" in answer.lower():
        source_docs = []
    
    sources = []
    for doc in source_docs:
        sources.append({
            "text": doc.page_content,
            "metadata": doc.metadata
        })
    
    return answer, sources

def process_question_background(prompt_id: int, user_id: int, question: str):
    """
    Background task to process the question with retry logic.
    Updates the prompt with the result or error.
    """
    db = SessionLocal()
    try:
        # Update status to processing
        prompt = db.query(Prompt).filter(Prompt.id == prompt_id).first()
        if not prompt:
            return
        
        prompt.status = "processing"
        db.commit()
        
        # Generate answer with retry logic
        try:
            answer, sources = _generate_answer_with_retry(user_id, question)
            
            # Update prompt with result
            prompt.answer = answer
            prompt.sources = sources
            prompt.status = "completed"
            prompt.error = None
            db.commit()
        except Exception as e:
            # Update prompt with error
            prompt.status = "failed"
            prompt.error = str(e)
            db.commit()
    finally:
        db.close()
