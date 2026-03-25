import logging
from sqlalchemy.orm import Session
from app.models.rag import Document, DocumentChunk
from app.utils.parser import extract_text
from app.utils.chunker import chunk_pages
from app.services.embedding_service import embed_texts

logger = logging.getLogger(__name__)


def process_document(document_id: int, file_bytes: bytes, db: Session) -> None:
    """
    Full ingestion pipeline — runs as a background task after upload:
      1. Parse file → extract text pages
      2. Chunk pages → overlapping text windows
      3. Generate embeddings via OpenAI
      4. Persist chunks + embeddings to PostgreSQL (pgvector)
      5. Update document status to 'ready'

    On any failure, sets document status to 'failed' with an error message.
    """
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        logger.error(f"Document {document_id} not found — aborting pipeline.")
        return

    try:
        logger.info(f"[Pipeline] Starting for document {document_id}: {document.original_name}")

        # Step 1: Parse
        pages = extract_text(file_bytes, document.original_name)
        logger.info(f"[Pipeline] Extracted {len(pages)} pages")

        # Step 2: Chunk
        chunks = chunk_pages(pages)
        logger.info(f"[Pipeline] Generated {len(chunks)} chunks")

        if not chunks:
            raise ValueError("No text content could be extracted from this document.")

        # Step 3: Embed (batch call to OpenAI)
        texts = [c["content"] for c in chunks]
        embeddings = embed_texts(texts)
        logger.info(f"[Pipeline] Generated {len(embeddings)} embeddings")

        # Step 4: Persist chunks
        for chunk_data, embedding_vector in zip(chunks, embeddings):
            chunk = DocumentChunk(
                document_id=document_id,
                chunk_index=chunk_data["chunk_index"],
                content=chunk_data["content"],
                token_count=chunk_data.get("token_count"),
                embedding=embedding_vector,
                chunk_metadata=chunk_data.get("metadata", {}),
            )
            db.add(chunk)

        # Step 5: Mark ready
        document.total_chunks = len(chunks)
        document.status = "ready"
        db.commit()
        logger.info(f"[Pipeline] Document {document_id} is ready with {len(chunks)} chunks.")

    except Exception as e:
        logger.error(f"[Pipeline] Failed for document {document_id}: {e}", exc_info=True)
        document.status = "failed"
        document.error_message = str(e)
        db.commit()
