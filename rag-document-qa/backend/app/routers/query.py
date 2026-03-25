import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.models.rag import Document, QueryLog
from app.schemas.schemas import QueryRequest, QueryResponse, QueryLogResponse
from app.services.query_service import answer_question

router = APIRouter()
logger = logging.getLogger(__name__)


@router.post("/", response_model=QueryResponse, summary="Ask a question about your documents")
def query_documents(
    payload: QueryRequest,
    db: Session = Depends(get_db),
):
    """
    Ask a natural language question. The system will:
    1. Embed your question
    2. Find the most semantically relevant document chunks
    3. Generate a grounded answer using GPT

    Set `document_id` to scope the search to a single document,
    or omit it to search across all uploaded documents.
    """
    # Validate document exists if scoped
    if payload.document_id is not None:
        doc = db.query(Document).filter(Document.id == payload.document_id).first()
        if not doc:
            raise HTTPException(status_code=404, detail="Document not found")
        if doc.status != "ready":
            raise HTTPException(
                status_code=422,
                detail=f"Document is not ready yet (status: {doc.status}). Please wait and try again."
            )

    try:
        return answer_question(
            question=payload.question,
            db=db,
            document_id=payload.document_id,
            top_k=payload.top_k,
        )
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        logger.error(f"Query failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Query processing failed. Please try again.")


@router.get("/history", response_model=List[QueryLogResponse],
            summary="Get recent query history")
def query_history(limit: int = 20, db: Session = Depends(get_db)):
    logs = (
        db.query(QueryLog)
        .order_by(QueryLog.created_at.desc())
        .limit(limit)
        .all()
    )
    return logs
