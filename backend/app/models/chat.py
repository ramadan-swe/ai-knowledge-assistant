from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship, Mapped
from sqlalchemy.sql import func
from app.core.database import Base

class Prompt(Base):
    __tablename__ = "prompts"

    id = Column(Integer, primary_key=True, index=True)
    question = Column(Text, nullable=False)
    answer = Column(Text, nullable=True) # Nullable for pending state
    sources = Column(JSON, nullable=True)
    status = Column(String(50), default="pending", nullable=False)
    error = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    chat_history_id = Column(Integer, ForeignKey("chat_history.id"), nullable=False)
    
    chat_history: Mapped["ChatHistory"] = relationship("ChatHistory", back_populates="prompts")


class ChatHistory(Base):
    __tablename__ = "chat_history"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    prompts: Mapped[list[Prompt]] = relationship("Prompt", back_populates="chat_history", cascade="all, delete-orphan")
