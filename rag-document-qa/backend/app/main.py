import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import engine, Base, init_pgvector
from app.routers import documents, query

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting RAG Document QA API...")
    try:
        init_pgvector()
        Base.metadata.create_all(bind=engine)
        logger.info("Database and pgvector extension ready.")
    except Exception as e:
        logger.error(f"Startup error: {e}")
        raise
    yield
    logger.info("RAG Document QA API shutting down.")


app = FastAPI(
    title="RAG Document QA API",
    description="""
## 📄 RAG Document Q&A System

Upload documents and ask questions in plain English. Powered by:
- **OpenAI embeddings** (`text-embedding-3-small`) for semantic search
- **pgvector** (PostgreSQL extension) for efficient vector similarity search
- **GPT-4o-mini** for grounded answer generation

### How It Works
1. **Upload** a PDF, TXT, or MD file → `POST /documents/upload`
2. **Wait** for processing (status becomes `ready`) → `GET /documents/{id}`
3. **Ask** questions about the content → `POST /query/`

### Key Design Principles
- Answers are grounded strictly in your documents — no hallucination
- Source chunks are returned with every answer for transparency
- Every query is logged for auditing and debugging
    """,
    version="1.0.0",
    contact={"name": "Nayana D U", "url": "https://github.com/Nayana-15"},
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(documents.router, prefix="/documents", tags=["Documents"])
app.include_router(query.router,     prefix="/query",     tags=["Query"])


@app.get("/", tags=["Health"])
def root():
    return {
        "message": "RAG Document QA API is running",
        "docs": "/docs",
        "version": "1.0.0",
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy", "version": "1.0.0"}
