from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


# ─── Document ─────────────────────────────────────────────────────────────────

class DocumentResponse(BaseModel):
    id: int
    filename: str
    original_name: str
    file_type: str
    file_size_bytes: int
    total_chunks: int
    status: str
    error_message: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class DocumentListResponse(BaseModel):
    total: int
    documents: List[DocumentResponse]


# ─── Query ────────────────────────────────────────────────────────────────────

class QueryRequest(BaseModel):
    question: str = Field(
        ...,
        min_length=3,
        max_length=1000,
        example="What are the key terms of the contract?"
    )
    document_id: Optional[int] = Field(
        None,
        description="Scope the search to a specific document. Omit to search all documents."
    )
    top_k: Optional[int] = Field(
        5,
        ge=1,
        le=20,
        description="Number of chunks to retrieve for context"
    )


class SourceChunk(BaseModel):
    chunk_id: int
    document_id: int
    document_name: str
    chunk_index: int
    content: str
    similarity_score: float


class QueryResponse(BaseModel):
    question: str
    answer: str
    sources: List[SourceChunk]
    model_used: str
    latency_ms: int


# ─── Query Log ────────────────────────────────────────────────────────────────

class QueryLogResponse(BaseModel):
    id: int
    question: str
    answer: str
    document_id: Optional[int]
    model_used: Optional[str]
    latency_ms: Optional[int]
    created_at: datetime

    model_config = {"from_attributes": True}
