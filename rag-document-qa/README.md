# 📄 RAG Document Q&A — Full Stack Application

> Semantic document search and question answering powered by OpenAI Embeddings, pgvector, and GPT-4o-mini — with a production-grade Angular 17 frontend.

![Stack](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square)
![Stack](https://img.shields.io/badge/Frontend-Angular%2017-DD0031?style=flat-square)
![Stack](https://img.shields.io/badge/DB-PostgreSQL%20+%20pgvector-336791?style=flat-square)
![Stack](https://img.shields.io/badge/AI-OpenAI%20GPT--4o--mini-412991?style=flat-square)
![Stack](https://img.shields.io/badge/Container-Docker-2496ED?style=flat-square)

---

## ✨ Features

| Feature | Details |
|---|---|
| 📤 Document Upload | PDF, TXT, Markdown — drag & drop or click |
| ⚙️ Background Processing | Files chunked + embedded asynchronously; UI polls for status |
| 🔍 Semantic Search | pgvector cosine similarity over OpenAI `text-embedding-3-small` |
| 🤖 Grounded Answers | GPT-4o-mini generates answers strictly from retrieved chunks |
| 📚 Source Attribution | Every answer shows ranked source chunks with similarity scores |
| 🗂️ Query History | All Q&A pairs logged and browsable |
| 🔐 JWT + RBAC Ready | Authentication scaffolding in FastAPI |
| 🐳 Fully Dockerised | One command to run everything |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Angular 17 Frontend                       │
│  Overview · Documents · Query · History   (port 4200)       │
└─────────────────────┬───────────────────────────────────────┘
                      │ HTTP / REST
┌─────────────────────▼───────────────────────────────────────┐
│                  FastAPI Backend  (port 8000)                │
│  /documents   /query   /health                              │
│  SQLAlchemy ORM · Background Tasks · JWT Auth               │
└──────────────────┬──────────────────────────────────────────┘
                   │
┌──────────────────▼──────────────────────────────────────────┐
│        PostgreSQL 16 + pgvector extension  (port 5432)       │
│  documents · document_chunks (Vector 1536) · query_logs     │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start (Docker — recommended)

### 1. Clone the repo
```bash
git clone https://github.com/Nayana-15/rag-document-qa.git
cd rag-document-qa
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env and add your OpenAI API key:
#   OPENAI_API_KEY=sk-...
```

### 3. Run everything
```bash
docker-compose up --build
```

| Service | URL |
|---|---|
| 🌐 Angular Frontend | http://localhost:4200 |
| ⚡ FastAPI Backend | http://localhost:8000 |
| 📖 API Swagger Docs | http://localhost:8000/docs |

---

## 🛠️ Local Development (without Docker)

### Backend
```bash
# Requires: Python 3.11+, PostgreSQL 14+ with pgvector

cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Set environment variables (or use .env file)
export DATABASE_URL=postgresql://postgres:password@localhost:5432/ragdb
export OPENAI_API_KEY=sk-...

uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
# Requires: Node.js 18+

cd frontend
npm install
npm start                          # Opens http://localhost:4200
```

---

## 📁 Project Structure

```
rag-document-qa/
├── backend/
│   ├── app/
│   │   ├── core/          # Database, config
│   │   ├── models/        # SQLAlchemy ORM models
│   │   ├── routers/       # FastAPI route handlers
│   │   ├── schemas/       # Pydantic request/response models
│   │   ├── services/      # Business logic (embedding, query, doc processing)
│   │   ├── utils/         # Chunker, parser
│   │   └── main.py        # App entrypoint + CORS
│   ├── requirements.txt
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── models/        # TypeScript interfaces (mirror backend schemas)
│   │   │   ├── services/      # ApiService, ToastService
│   │   │   ├── pages/
│   │   │   │   ├── home/      # Overview dashboard
│   │   │   │   ├── documents/ # Upload + list + delete
│   │   │   │   ├── query/     # Q&A interface with source viewer
│   │   │   │   └── history/   # Query log browser
│   │   │   ├── app.component.ts   # Shell + sidebar nav
│   │   │   ├── app.routes.ts
│   │   │   └── app.config.ts
│   │   ├── environments/
│   │   └── styles.scss        # Design system (CSS variables, components)
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 🔌 API Reference

### Documents
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/documents/upload` | Upload a file (multipart/form-data) |
| `GET` | `/documents/` | List all documents |
| `GET` | `/documents/{id}` | Get document status |
| `DELETE` | `/documents/{id}` | Delete document + chunks |

### Query
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/query/` | Ask a question, get a sourced answer |
| `GET` | `/query/history` | Retrieve recent Q&A logs |

Full interactive docs available at `http://localhost:8000/docs`

---

## 🧠 How RAG Works

1. **Chunking** — uploaded documents are split into overlapping text chunks (default: 500 chars, 50 overlap)
2. **Embedding** — each chunk is embedded with `text-embedding-3-small` (1536 dimensions)
3. **Storage** — embeddings stored in PostgreSQL via pgvector extension
4. **Retrieval** — incoming question is embedded; cosine similarity finds top-k chunks
5. **Generation** — GPT-4o-mini receives question + retrieved context, returns grounded answer

---

## 🛡️ Tech Stack

**Backend:** FastAPI · SQLAlchemy ORM · PostgreSQL · pgvector · OpenAI SDK · PyMuPDF · Pydantic v2 · JWT Auth

**Frontend:** Angular 17 (Standalone Components) · TypeScript · RxJS · Angular Router · HttpClient

**Infrastructure:** Docker · Docker Compose · Nginx · Uvicorn

---

## 👤 Author

**Nayana D U** — Full Stack Developer  
[GitHub](https://github.com/Nayana-15) · [LinkedIn](https://www.linkedin.com/in/nayana-d-u)
