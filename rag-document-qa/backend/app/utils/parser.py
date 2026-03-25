import io
import logging
from pathlib import Path
from typing import List, Dict

logger = logging.getLogger(__name__)


def extract_text(file_bytes: bytes, filename: str) -> List[Dict]:
    """
    Extract text from uploaded file.
    Returns list of page dicts: [{"page": 1, "text": "..."}]
    """
    ext = Path(filename).suffix.lower()

    if ext == ".pdf":
        return _extract_pdf(file_bytes)
    elif ext in (".txt", ".md"):
        return _extract_plaintext(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: {ext}")


def _extract_pdf(file_bytes: bytes) -> List[Dict]:
    """Extract text from PDF using PyMuPDF (fitz)."""
    try:
        import fitz  # PyMuPDF
    except ImportError:
        raise ImportError("PyMuPDF not installed. Run: pip install pymupdf")

    pages = []
    doc = fitz.open(stream=file_bytes, filetype="pdf")

    for page_num in range(len(doc)):
        page = doc[page_num]
        text = page.get_text("text").strip()
        if text:
            pages.append({
                "page": page_num + 1,
                "text": text,
            })

    doc.close()
    logger.info(f"Extracted {len(pages)} pages from PDF")
    return pages


def _extract_plaintext(file_bytes: bytes) -> List[Dict]:
    """Treat plain text as a single page."""
    text = file_bytes.decode("utf-8", errors="replace").strip()
    return [{"page": 1, "text": text}]
