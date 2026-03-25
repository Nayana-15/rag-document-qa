import os
import uuid
import logging
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.config import get_settings
from app.models.rag import Document
from app.schemas.schemas import DocumentResponse, DocumentListResponse
from app.services.document_service import process_document

router = APIRouter()
logger = logging.getLogger(__name__)
settings = get_settings()

MAX_FILE_BYTES = settings.MAX_FILE_SIZE_MB * 1024 * 1024


@router.post("/upload", response_model=DocumentResponse, status_code=202,
             summary="Upload a document for indexing")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """
    Upload a PDF, TXT, or MD file. The document is saved to the database
    immediately (status='processing') and the embedding pipeline runs
    in the background. Poll GET /documents/{id} to check when status='ready'.
    """
    # Validate extension
    ext = Path(file.filename).suffix.lower()
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type '{ext}' not supported. Allowed: {settings.ALLOWED_EXTENSIONS}"
        )

    # Read and validate size
    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum size is {settings.MAX_FILE_SIZE_MB}MB."
        )

    # Create document record
    safe_name = f"{uuid.uuid4().hex}{ext}"
    document = Document(
        filename=safe_name,
        original_name=file.filename,
        file_type=ext.lstrip("."),
        file_size_bytes=len(file_bytes),
        status="processing",
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    # Queue background processing
    background_tasks.add_task(process_document, document.id, file_bytes, db)
    logger.info(f"Queued processing for document {document.id}: {file.filename}")

    return document


@router.get("/", response_model=DocumentListResponse, summary="List all documents")
def list_documents(db: Session = Depends(get_db)):
    docs = db.query(Document).order_by(Document.created_at.desc()).all()
    return DocumentListResponse(total=len(docs), documents=docs)


@router.get("/{document_id}", response_model=DocumentResponse, summary="Get document status")
def get_document(document_id: int, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc


@router.delete("/{document_id}", status_code=204, summary="Delete a document and its chunks")
def delete_document(document_id: int, db: Session = Depends(get_db)):
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    db.delete(doc)
    db.commit()
    logger.info(f"Deleted document {document_id} and all associated chunks.")
