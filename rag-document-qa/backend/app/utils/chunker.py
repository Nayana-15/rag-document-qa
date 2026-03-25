import logging
from typing import List, Dict
from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


def chunk_pages(pages: List[Dict]) -> List[Dict]:
    """
    Split extracted pages into overlapping text chunks.

    Uses a simple character-based sliding window that respects sentence
    boundaries where possible.

    Returns:
        List of dicts: [{"chunk_index": 0, "content": "...", "metadata": {...}}]
    """
    chunk_size = settings.CHUNK_SIZE * 4      # ~4 chars per token (rough estimate)
    overlap = settings.CHUNK_OVERLAP * 4

    chunks = []
    chunk_index = 0

    for page_dict in pages:
        page_num = page_dict["page"]
        text = page_dict["text"].strip()

        if not text:
            continue

        start = 0
        while start < len(text):
            end = start + chunk_size

            # Try to break at a sentence boundary
            if end < len(text):
                boundary = _find_sentence_boundary(text, end)
                end = boundary if boundary > start else end

            chunk_text = text[start:end].strip()

            if len(chunk_text) > 50:  # skip tiny fragments
                chunks.append({
                    "chunk_index": chunk_index,
                    "content": chunk_text,
                    "token_count": len(chunk_text) // 4,
                    "metadata": {"page": page_num, "start_char": start},
                })
                chunk_index += 1

            start = end - overlap  # sliding window with overlap

    logger.info(f"Generated {len(chunks)} chunks from {len(pages)} pages")
    return chunks


def _find_sentence_boundary(text: str, position: int, search_window: int = 200) -> int:
    """Find the nearest sentence-ending punctuation before `position`."""
    search_start = max(0, position - search_window)
    snippet = text[search_start:position]

    for punct in (". ", ".\n", "! ", "? ", ".\t"):
        idx = snippet.rfind(punct)
        if idx != -1:
            return search_start + idx + len(punct)

    return position  # fallback: hard cut
