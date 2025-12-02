from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from app.api import deps
from app.services import retrieval
from app.schemas.chat import ChatRequest, ChatResponse, ChatHistory as ChatHistorySchema, ChatHistoryUpdate
from app.models.chat import ChatHistory

router = APIRouter()

@router.post("/ask", response_model=ChatResponse)
def ask_question(
    request: ChatRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(deps.get_db),
    current_user: Any = Depends(deps.get_current_user),
) -> Any:
    # Create pending prompt and return immediately
    result = retrieval.ask_question(db, request.question, current_user.id, request.chat_history_id)
    
    # Schedule background processing
    background_tasks.add_task(
        retrieval.process_question_background,
        result["prompt_id"],
        current_user.id,
        request.question
    )
    
    return result

@router.get("/chat/history", response_model=List[ChatHistorySchema])
def get_chat_history(
    db: Session = Depends(deps.get_db),
    current_user: Any = Depends(deps.get_current_user),
) -> Any:
    return db.query(ChatHistory).filter(
        ChatHistory.user_id == current_user.id
    ).order_by(
        ChatHistory.created_at.desc()
    ).all()

@router.put("/chat/history/{chat_id}", response_model=ChatHistorySchema)
def update_chat_title(
    chat_id: int,
    chat_update: ChatHistoryUpdate,
    db: Session = Depends(deps.get_db),
    current_user: Any = Depends(deps.get_current_user),
) -> Any:
    chat = db.query(ChatHistory).filter(
        ChatHistory.id == chat_id,
        ChatHistory.user_id == current_user.id
    ).first()
    
    if not chat:
        raise HTTPException(status_code=404, detail="Chat not found")
        
    chat.title = chat_update.title
    db.commit()
    db.refresh(chat)
    return chat
