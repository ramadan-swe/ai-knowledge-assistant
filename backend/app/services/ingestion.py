import os
import shutil
from typing import List
from fastapi import UploadFile
from sqlalchemy.orm import Session
from langchain_community.document_loaders import PyPDFLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_openai import OpenAIEmbeddings
from langchain_community.vectorstores import Chroma
from app.core.config import settings
from app.models.document import Document, Chunk, EmbeddingMetadata

def process_upload(
    db: Session,
    files: List[UploadFile],
    user_id: int
):
    results = {
        "message": "success",
        "document_count": 0,
        "chunks_added": 0
    }
    
    # Ensure temp directory exists
    os.makedirs("tmp", exist_ok=True)
    
    # Check if OpenAI API key is provided
    if settings.OPENAI_API_KEY:
        embeddings = OpenAIEmbeddings(
            model="text-embedding-3-small",
            openai_api_key=settings.OPENAI_API_KEY
        )
    else:
        # Fallback to FakeEmbeddings for testing/mocking
        from langchain_community.embeddings import FakeEmbeddings
        embeddings = FakeEmbeddings(size=1536) # Match OpenAI/Titan size roughly or just standard
    vector_store = Chroma(
        persist_directory="/chroma/data",
        embedding_function=embeddings,
        collection_name=f"user_{user_id}"
    )

    for file in files:
        file_path = f"tmp/{file.filename}"
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Load document
        if file.filename.endswith(".pdf"):
            loader = PyPDFLoader(file_path)
        else:
            loader = TextLoader(file_path)
            
        docs = loader.load()
        
        # Clean and split
        text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
        chunks = text_splitter.split_documents(docs)
        
        # Save Document to DB
        db_doc = Document(
            user_id=user_id,
            filename=file.filename,
            type=file.filename.split(".")[-1],
            size=file.size
        )
        db.add(db_doc)
        db.commit()
        db.refresh(db_doc)
        
        # Process chunks
        chunk_texts = [chunk.page_content.replace("\x00", "") for chunk in chunks]
        
        # Filter out empty chunks
        chunk_texts = [text for text in chunk_texts if text.strip()]
        
        if not chunk_texts:
            # Skip this document if no valid chunks
            os.remove(file_path)
            continue
            
        metadatas = [
            {"document_id": db_doc.id, "chunk_index": i, "user_id": user_id, "source": file.filename}
            for i in range(len(chunk_texts))
        ]
        
        # Add to Chroma
        ids = vector_store.add_texts(texts=chunk_texts, metadatas=metadatas)
        
        # Save Chunks and Metadata to DB
        for i, (text, chroma_id) in enumerate(zip(chunk_texts, ids)):
            db_chunk = Chunk(
                document_id=db_doc.id,
                chunk_index=i,
                text=text
            )
            db.add(db_chunk)
            db.commit()
            db.refresh(db_chunk)
            
            db_meta = EmbeddingMetadata(
                chunk_id=db_chunk.id,
                chroma_vector_id=chroma_id
            )
            db.add(db_meta)
            
        db.commit()
        
        # Cleanup
        os.remove(file_path)
        
        results["document_count"] += 1
        results["chunks_added"] += len(chunks)
        
    return results
