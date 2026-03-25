import time
import logging
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.models.rag import Document, DocumentChunk, QueryLog
from app.schemas.schemas import QueryResponse, SourceChunk
from app.services.embedding_service import embed_query, generate_answer
from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


def retrieve_chunks(
    query_embedding: List[float],
    db: Session,
    document_id: Optional[int] = None,
    top_k: int = 5,
) -> List[DocumentChunk]:
    """
    Retrieve the most semantically similar chunks using pgvector cosine similarity.

    pgvector operator  <=>  computes cosine distance (0 = identical, 2 = opposite).
    We ORDER BY distance ASC to get the closest chunks first.
    """
    # Build the embedding literal for pgvector
    vector_literal = "[" + ",".join(str(v) for v in query_embedding) + "]"

    base_query = """
        SELECT
            dc.id,
            dc.document_id,
            dc.chunk_index,
            dc.content,
            dc.chunk_metadata,
            1 - (dc.embedding <=> :embedding ::vector) AS similarity
        FROM document_chunks dc
        JOIN documents d ON d.id = dc.document_id
        WHERE d.status = 'ready'
          AND dc.embedding IS NOT NULL
          {doc_filter}
        ORDER BY dc.embedding <=> :embedding ::vector
        LIMIT :top_k
    """

    doc_filter = "AND dc.document_id = :doc_id" if document_id else ""
    sql = text(base_query.format(doc_filter=doc_filter))

    params: dict = {"embedding": vector_literal, "top_k": top_k}
    if document_id:
        params["doc_id"] = document_id

    rows = db.execute(sql, params).fetchall()
    return rows


def answer_question(
    question: str,
    db: Session,
    document_id: Optional[int] = None,
    top_k: int = 5,
) -> QueryResponse:
    """
    Full RAG query flow:
      1. Embed the user's question
      2. Vector search for top-k similar chunks
      3. Build context string from retrieved chunks
      4. Call GPT to generate a grounded answer
      5. Log the query + answer
      6. Return structured response with source attribution
    """
    start_time = time.time()

    # Step 1: Embed question
    logger.info(f"Processing query: '{question[:80]}...' " if len(question) > 80 else f"Processing query: '{question}'")
    query_vector = embed_query(question)

    # Step 2: Retrieve relevant chunks
    rows = retrieve_chunks(query_vector, db, document_id=document_id, top_k=top_k)

    if not rows:
        answer = "No relevant documents found. Please upload documents before querying."
        return QueryResponse(
            question=question,
            answer=answer,
            sources=[],
            model_used=settings.CHAT_MODEL,
            latency_ms=int((time.time() - start_time) * 1000),
        )

    # Filter by similarity threshold
    filtered_rows = [r for r in rows if r.similarity >= settings.SIMILARITY_THRESHOLD]
    if not filtered_rows:
        filtered_rows = rows[:3]  # fallback: use top 3 even below threshold

    # Step 3: Build context
    context_chunks = [r.content for r in filtered_rows]

    # Fetch document names for source attribution
    doc_ids = list({r.document_id for r in filtered_rows})
    docs = {d.id: d for d in db.query(Document).filter(Document.id.in_(doc_ids)).all()}

    # Step 4: Generate answer
    answer = generate_answer(question, context_chunks, model=settings.CHAT_MODEL)
    latency_ms = int((time.time() - start_time) * 1000)

    # Step 5: Build sources list
    sources = [
        SourceChunk(
            chunk_id=row.id,
            document_id=row.document_id,
            document_name=docs.get(row.document_id, {}) and docs[row.document_id].original_name or "Unknown",
            chunk_index=row.chunk_index,
            content=row.content[:300] + "..." if len(row.content) > 300 else row.content,
            similarity_score=round(float(row.similarity), 4),
        )
        for row in filtered_rows
    ]

    # Step 6: Log query
    log = QueryLog(
        question=question,
        answer=answer,
        document_id=document_id,
        chunks_used=[r.id for r in filtered_rows],
        model_used=settings.CHAT_MODEL,
        latency_ms=latency_ms,
    )
    db.add(log)
    db.commit()

    logger.info(f"Query answered in {latency_ms}ms using {len(filtered_rows)} chunks.")

    return QueryResponse(
        question=question,
        answer=answer,
        sources=sources,
        model_used=settings.CHAT_MODEL,
        latency_ms=latency_ms,
    )
