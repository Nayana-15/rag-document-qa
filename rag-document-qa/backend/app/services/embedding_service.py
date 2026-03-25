import logging
import time
from typing import List
from openai import OpenAI
from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

_client: OpenAI | None = None


def get_openai_client() -> OpenAI:
    global _client
    if _client is None:
        if not settings.OPENAI_API_KEY:
            raise ValueError("OPENAI_API_KEY is not set in environment variables.")
        _client = OpenAI(api_key=settings.OPENAI_API_KEY)
    return _client


def embed_texts(texts: List[str]) -> List[List[float]]:
    """
    Generate embeddings for a list of texts using OpenAI.
    Batches requests to stay within API limits (max 2048 inputs per call).

    Returns: list of embedding vectors (each is a list of 1536 floats)
    """
    if not texts:
        return []

    client = get_openai_client()
    all_embeddings = []
    batch_size = 100  # safe batch size

    for i in range(0, len(texts), batch_size):
        batch = texts[i:i + batch_size]
        logger.info(f"Embedding batch {i // batch_size + 1} ({len(batch)} texts)...")

        retries = 3
        for attempt in range(retries):
            try:
                response = client.embeddings.create(
                    model=settings.EMBEDDING_MODEL,
                    input=batch,
                )
                batch_embeddings = [item.embedding for item in response.data]
                all_embeddings.extend(batch_embeddings)
                break
            except Exception as e:
                if attempt < retries - 1:
                    wait = 2 ** attempt
                    logger.warning(f"Embedding attempt {attempt + 1} failed: {e}. Retrying in {wait}s...")
                    time.sleep(wait)
                else:
                    logger.error(f"Embedding failed after {retries} attempts: {e}")
                    raise

    return all_embeddings


def embed_query(question: str) -> List[float]:
    """Embed a single query string."""
    results = embed_texts([question])
    return results[0]


def generate_answer(question: str, context_chunks: List[str], model: str | None = None) -> str:
    """
    Send retrieved chunks + question to GPT for answer generation.

    Uses a structured prompt that grounds the model strictly in the
    provided context to minimise hallucination.
    """
    client = get_openai_client()
    _model = model or settings.CHAT_MODEL

    context_text = "\n\n---\n\n".join(
        f"[Chunk {i + 1}]\n{chunk}" for i, chunk in enumerate(context_chunks)
    )

    system_prompt = """You are a precise document assistant. Answer the user's question
using ONLY the context provided below. If the answer is not in the context, say:
"I could not find the answer in the provided documents."

Do not make up information. Cite which chunk your answer comes from when possible."""

    user_prompt = f"""Context:
{context_text}

Question: {question}

Answer:"""

    response = client.chat.completions.create(
        model=_model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.1,   # low temperature = more factual, less creative
        max_tokens=1000,
    )

    return response.choices[0].message.content.strip()
