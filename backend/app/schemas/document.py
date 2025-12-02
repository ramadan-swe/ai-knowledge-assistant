from typing import Optional, List
from pydantic import BaseModel
from datetime import datetime

class DocumentBase(BaseModel):
    filename: str
    type: str
    size: int

class Document(DocumentBase):
    id: int
    user_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class DocumentResponse(BaseModel):
    message: str
    document_count: int
    chunks_added: int
