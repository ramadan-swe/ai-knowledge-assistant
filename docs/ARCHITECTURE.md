# Architecture Overview
This document serves as a critical, living template designed to equip agents with a rapid and comprehensive understanding of the codebase's architecture, enabling efficient navigation and effective contribution from day one. Update this document as the codebase evolves.

## 1. Project Structure

```
ai-knowledge-assistant/
├── backend/                    # FastAPI server-side application
│   ├── app/                    # Main application code
│   │   ├── api/                # API layer
│   │   │   ├── api.py          # API router aggregator
│   │   │   ├── deps.py         # Dependency injection utilities
│   │   │   └── endpoints/      # API endpoint modules
│   │   │       ├── auth.py     # Authentication endpoints (signup, login)
│   │   │       ├── chat.py     # Chat/prompt endpoints
│   │   │       └── documents.py # Document management endpoints
│   │   ├── core/               # Core utilities and configuration
│   │   │   ├── config.py       # Application settings
│   │   │   ├── database.py     # Database connection and session
│   │   │   └── security.py     # JWT and password hashing
│   │   ├── models/             # SQLAlchemy ORM models
│   │   │   ├── user.py         # User model
│   │   │   ├── document.py     # Document model
│   │   │   └── chat.py         # ChatHistory and Prompt models
│   │   ├── schemas/            # Pydantic schemas for validation
│   │   │   ├── user.py         # User schemas
│   │   │   ├── document.py     # Document schemas
│   │   │   └── chat.py         # Chat schemas
│   │   ├── services/           # Business logic layer
│   │   │   ├── ingestion.py    # Document ingestion and vectorization
│   │   │   └── retrieval.py    # RAG retrieval and LLM interaction
│   │   ├── alembic/            # Database migrations
│   │   │   └── versions/       # Migration scripts
│   │   └── main.py             # FastAPI application entry point
│   ├── tests/                  # Backend unit and integration tests
│   │   ├── conftest.py         # Pytest fixtures
│   │   ├── api/                # API endpoint tests
│   │   └── services/           # Service layer tests
│   ├── Dockerfile              # Backend container definition
│   ├── requirements.txt        # Python dependencies
│   └── alembic.ini             # Alembic configuration
├── frontend/                   # Next.js client application
│   ├── app/                    # Next.js 14 app router pages
│   │   ├── login/              # Authentication page
│   │   ├── chat/               # Chat interface
│   │   ├── docs/               # Document management page
│   │   ├── settings/           # Settings/dashboard page
│   │   └── layout.tsx          # Root layout
│   ├── components/             # Reusable React components
│   │   ├── Sidebar.tsx         # Navigation sidebar
│   │   ├── Navbar.tsx          # Top navigation bar
│   │   ├── Toast.tsx           # Toast notifications
│   │   ├── ConfirmDialog.tsx   # Confirmation dialogs
│   │   └── ui/                 # UI primitives (button, input, etc.)
│   ├── contexts/               # React contexts
│   │   └── ToastContext.tsx    # Toast notification provider
│   ├── lib/                    # Frontend utilities
│   │   ├── api.ts              # Axios API client with interceptors
│   │   └── utils.ts            # Utility functions
│   ├── public/                 # Static assets
│   ├── Dockerfile              # Frontend container definition
│   ├── package.json            # Node.js dependencies
│   └── tailwind.config.ts      # Tailwind CSS configuration
├── docs/                       # Project documentation
│   └── ARCHITECTURE.md         # This document
├── docker-compose.yml          # Multi-container orchestration
├── .env                        # Environment variables
├── .gitignore                  # Git ignore rules
├── LICENSE                     # GPL-3.0 license
└── README.md                   # Project overview
```

## 2. High-Level System Diagram

```
┌─────────┐
│  User   │
└────┬────┘
     │
     ▼
┌──────────────────────────────────────────┐
│   Frontend (Next.js)                     │
│   - React Components                     │
│   - TanStack Query for state management  │
│   - Tailwind CSS for styling             │
└──────────────┬───────────────────────────┘
               │ HTTP/REST
               ▼
┌──────────────────────────────────────────┐
│   Backend API (FastAPI)                  │
│   - JWT Authentication                   │
│   - RESTful Endpoints                    │
│   - Background Tasks (async)             │
└──┬────────┬──────────┬───────────────────┘
   │        │          │
   │        │          └──────────────┐
   │        │                         │
   ▼        ▼                         ▼
┌─────┐  ┌──────────┐         ┌──────────────┐
│ DB  │  │ ChromaDB │         │ LLM Services │
│(PG) │  │ (Vector) │         │ - AWS Bedrock│
└─────┘  └──────────┘         │ - OpenAI     │
                               └──────────────┘
```

**Data Flow:**
1. User uploads documents → Backend ingests → Splits into chunks → Generates embeddings → Stores in ChromaDB
2. User asks question → Backend retrieves relevant chunks from ChromaDB → Sends to LLM with context → Returns answer
3. All interactions are authenticated via JWT tokens
4. Chat history and prompts are stored in PostgreSQL

## 3. Core Components

### 3.1. Frontend

**Name:** AI Knowledge Assistant Web App

**Description:** A modern, responsive web application built with Next.js 14 that provides users with an intuitive interface to upload documents, ask questions, and manage their knowledge base. Features include:
- Document upload and management
- Real-time chat interface with AI assistant
- Chat history with editable titles
- User authentication and profile management
- Dashboard with usage statistics

**Technologies:**
- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- TanStack Query (React Query) for server state
- Axios for API communication

**Deployment:** Docker container (port 3000)

### 3.2. Backend Services

#### 3.2.1. API Service

**Name:** FastAPI Backend

**Description:** A high-performance REST API that handles all business logic including:
- User authentication and authorization (JWT)
- Document ingestion and vectorization
- RAG (Retrieval-Augmented Generation) for question answering
- Chat history management
- Asynchronous background task processing with retry logic

**Technologies:**
- Python 3.11
- FastAPI (async web framework)
- SQLAlchemy (ORM)
- Alembic (database migrations)
- LangChain (LLM orchestration)
- Tenacity (retry logic)
- Uvicorn (ASGI server)

**Key Features:**
- Async/await for concurrent request handling
- Background tasks for long-running operations
- Automatic retry with exponential backoff
- JWT-based authentication
- CORS middleware for frontend communication

**Deployment:** Docker container (port 8000)

#### 3.2.2. Document Ingestion Service

**Name:** Document Processing Pipeline

**Description:** Handles document upload, parsing, chunking, and vectorization. Supports PDF documents with plans to expand to other formats.

**Technologies:**
- PyPDF for PDF parsing
- LangChain Text Splitters for chunking
- OpenAI/AWS Bedrock for embeddings
- ChromaDB for vector storage

**Process:**
1. Receive PDF upload
2. Extract text content
3. Split into semantic chunks (RecursiveCharacterTextSplitter)
4. Generate embeddings for each chunk
5. Store in user-specific ChromaDB collection

#### 3.2.3. Retrieval Service

**Name:** RAG Question Answering Service

**Description:** Implements Retrieval-Augmented Generation to answer user questions based on their uploaded documents.

**Technologies:**
- LangChain RetrievalQA
- ChromaDB for similarity search
- AWS Bedrock (Nova Micro) or OpenAI for LLM
- Tenacity for retry logic

**Process:**
1. Receive user question
2. Create pending prompt in database
3. Background task: Retrieve relevant chunks (similarity search with threshold 0.4)
4. Send chunks + question to LLM
5. Update prompt with answer or error
6. Frontend polls for completion

## 4. Data Stores

### 4.1. PostgreSQL Database

**Name:** Primary Relational Database

**Type:** PostgreSQL 15

**Purpose:** Stores all structured application data including users, documents metadata, chat history, and prompts.

**Key Tables:**
- `users` - User accounts (email, password_hash, created_at)
- `documents` - Document metadata (filename, upload_date, user_id)
- `chat_history` - Chat conversations (title, user_id, created_at)
- `prompts` - Individual Q&A pairs (question, answer, sources, status, error, chat_history_id)

**Deployment:** Docker container with persistent volume

### 4.2. ChromaDB Vector Store

**Name:** Vector Database for Embeddings

**Type:** ChromaDB (open-source embedding database)

**Purpose:** Stores document embeddings for semantic similarity search. Each user has their own collection (namespace).

**Key Features:**
- Persistent storage
- Similarity search with score thresholds
- Metadata filtering
- User isolation via collections

**Deployment:** Docker container (port 8001) with persistent volume

## 5. External Integrations / APIs

### AWS Bedrock

**Purpose:** LLM inference and embeddings generation

**Models Used:**
- `amazon.nova-micro-v1:0` - Chat completion
- `amazon.titan-embed-text-v2:0` - Text embeddings

**Integration Method:** LangChain AWS integration (`langchain-aws`)

### OpenAI (Optional)

**Purpose:** Alternative LLM provider for embeddings

**Models Used:**
- `text-embedding-3-small` - Text embeddings

**Integration Method:** LangChain OpenAI integration (`langchain-openai`)

## 6. Deployment & Infrastructure

**Containerization:** Docker + Docker Compose

**Services:**
- `api` - FastAPI backend (port 8000)
- `frontend` - Next.js app (port 3000)
- `db` - PostgreSQL 15 (port 5432)
- `chroma` - ChromaDB (port 8001)

**Volumes:**
- `postgres_data` - Database persistence
- `chroma_data` - Vector store persistence

**Environment Variables:**
- `DATABASE_URL` - PostgreSQL connection string
- `SECRET_KEY` - JWT signing key
- `OPENAI_API_KEY` - OpenAI API key (optional)
- `AWS_ACCESS_KEY_ID` - AWS credentials
- `AWS_SECRET_ACCESS_KEY` - AWS credentials
- `AWS_REGION` - AWS region

**Development Setup:**
```bash
docker-compose up --build
```

**Testing:**
```bash
# Backend tests
docker-compose run --rm api python -m pytest tests/ -v

# Frontend (not yet implemented)
cd frontend && npm test
```

**Monitoring & Logging:**
- Container logs via `docker-compose logs`
- FastAPI automatic API documentation at `/docs`
- Database migrations tracked via Alembic

## 7. Security Considerations

**Authentication:** JWT (JSON Web Tokens) with Bearer scheme

**Authorization:** User-based access control - users can only access their own documents and chats

**Password Security:** Bcrypt hashing with salt

**Data Encryption:**
- TLS/HTTPS in production (not configured in dev)
- Passwords hashed at rest
- JWT tokens for stateless authentication

**API Security:**
- CORS middleware configured
- Request validation via Pydantic schemas
- SQL injection prevention via SQLAlchemy ORM
- User isolation in vector store (separate collections)

**Key Security Practices:**
- Environment variables for secrets
- No hardcoded credentials
- User data isolation
- Input validation on all endpoints

## 8. Development & Testing Environment

**Local Setup:**
1. Clone repository
2. Create `.env` file with required variables
3. Run `docker-compose up --build`
4. Access frontend at `http://localhost:3000`
5. Access API docs at `http://localhost:8000/docs`

**Testing Frameworks:**
- **Backend:** pytest, pytest-asyncio, pytest-mock, pytest-cov
- **Frontend:** Not yet implemented (planned: Jest, React Testing Library)

**Code Quality Tools:**
- Python: Black (planned), Flake8 (planned)
- TypeScript: ESLint (configured), TypeScript compiler

**Database Migrations:**
```bash
# Create migration
docker-compose run --rm api alembic revision --autogenerate -m "description"

# Apply migrations
docker-compose run --rm api alembic upgrade head
```

## 9. Key Features & Implementation Details

### Async Background Tasks
- Chat prompts are processed asynchronously using FastAPI BackgroundTasks
- Immediate response with `status: "pending"`
- Frontend polls every 2 seconds until completion
- Automatic retry with exponential backoff (up to 3 attempts)

### Chat History Management
- Conversations grouped by `ChatHistory` with editable titles
- Individual Q&A pairs stored as `Prompt` objects
- Inline title editing in sidebar
- Ordered by creation date (newest first)

### Document Ingestion
- PDF parsing with PyPDF
- Recursive character text splitting (chunk size: configurable)
- User-specific ChromaDB collections
- Metadata tracking (filename, upload date)

### RAG Implementation
- Similarity search with score threshold (0.4)
- Context-aware prompting
- Multi-language support (AI responds in same language as question)
- Greeting detection (no context retrieval for greetings)
- Source citation with page numbers

## 10. Future Considerations / Roadmap

**Planned Features:**
- [ ] Support for more document formats (DOCX, TXT, Markdown)
- [ ] Conversation memory (multi-turn context)
- [ ] Advanced search and filtering
- [ ] Document versioning
- [ ] Collaborative workspaces
- [ ] API rate limiting
- [ ] Comprehensive frontend testing
- [ ] Production deployment guide
- [ ] Monitoring and observability (Prometheus/Grafana)

**Technical Debt:**
- Migrate to `langchain-chroma` (current ChromaDB integration is deprecated)
- Update Pydantic schemas to use ConfigDict (v2 syntax)
- Add comprehensive error handling and logging
- Implement request rate limiting
- Add API versioning

## 11. Project Identification

**Project Name:** AI Knowledge Assistant

**Repository URL:** [Insert Repository URL]

**Primary Contact/Team:** Ahmed (Developer)

**Date of Last Update:** 2025-12-02

**License:** GPL-3.0

## 12. Glossary / Acronyms

**RAG:** Retrieval-Augmented Generation - A technique that enhances LLM responses by retrieving relevant context from a knowledge base

**LLM:** Large Language Model - AI models like GPT, Claude, or Bedrock Nova used for text generation

**JWT:** JSON Web Token - A compact, URL-safe means of representing claims for authentication

**ORM:** Object-Relational Mapping - SQLAlchemy provides Python object interface to database

**CORS:** Cross-Origin Resource Sharing - Security feature for API access from different origins

**Vector Store:** Database optimized for storing and searching high-dimensional embeddings

**Embeddings:** Numerical vector representations of text that capture semantic meaning

**ChromaDB:** Open-source embedding database for vector similarity search

**Alembic:** Database migration tool for SQLAlchemy

**FastAPI:** Modern, fast Python web framework for building APIs

**Next.js:** React framework with server-side rendering and routing

**TanStack Query:** Powerful data synchronization library for React (formerly React Query)