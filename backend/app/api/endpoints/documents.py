from typing import Any, List
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.services import ingestion
from app.models.document import Document
from app.schemas.document import Document as DocumentSchema, DocumentResponse

router = APIRouter()

@router.post("/upload", response_model=DocumentResponse)
def upload_documents(
    files: List[UploadFile] = File(...),
    db: Session = Depends(deps.get_db),
    current_user: Any = Depends(deps.get_current_user),
) -> Any:
    return ingestion.process_upload(db, files, current_user.id)

@router.get("/docs", response_model=List[DocumentSchema])
def list_documents(
    db: Session = Depends(deps.get_db),
    current_user: Any = Depends(deps.get_current_user),
) -> Any:
    return db.query(Document).filter(Document.user_id == current_user.id).all()

@router.get("/docs/{id}", response_model=DocumentSchema)
def get_document(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: Any = Depends(deps.get_current_user),
) -> Any:
    doc = db.query(Document).filter(Document.id == id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc

@router.delete("/docs/{id}")
def delete_document(
    id: int,
    db: Session = Depends(deps.get_db),
    current_user: Any = Depends(deps.get_current_user),
) -> Any:
    doc = db.query(Document).filter(Document.id == id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    chroma = Chroma(
        collection_name="documents",
        persist_directory=f"/chroma/data/user_{current_user.id}",
    )
    # delete document from chromadb
    chroma._collection.delete(where={"document_id": doc.id})
    chroma.persist()
    
    
    db.delete(doc)
    db.commit()
    return {"message": "Document deleted"}
