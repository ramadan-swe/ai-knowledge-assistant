from typing import Optional, List, Any
from pydantic import BaseModel
from datetime import datetime

class ChatRequest(BaseModel):
    question: str
    chat_history_id: Optional[int] = None

class ChatResponse(BaseModel):
    answer: Optional[str] = None
    sources: Optional[List[Any]] = None
    chat_history_id: int
    prompt_id: int
    status: str
    error: Optional[str] = None

class Prompt(BaseModel):
    id: int
    question: str
    answer: Optional[str] = None
    sources: Optional[List[Any]] = None
    status: str
    error: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True

class ChatHistory(BaseModel):
    id: int
    user_id: int
    title: str
    created_at: datetime
    prompts: List[Prompt] = []

    class Config:
        from_attributes = True

class ChatHistoryUpdate(BaseModel):
    title: str
