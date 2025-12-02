# AI Knowledge Assistant

A powerful RAG (Retrieval-Augmented Generation) application that allows users to upload documents and ask questions about them using AI. Built with FastAPI, Next.js, PostgreSQL, and ChromaDB.

![License](https://img.shields.io/badge/license-GPL--3.0-blue.svg)
![Python](https://img.shields.io/badge/python-3.11-blue.svg)
![Next.js](https://img.shields.io/badge/next.js-14-black.svg)

## Features

- **Document Upload & Management** - Upload PDF documents to your personal knowledge base
- **Intelligent Q&A** - Ask questions and get AI-powered answers based on your documents
- **RAG Implementation** - Retrieval-Augmented Generation for accurate, context-aware responses
- **User Authentication** - Secure JWT-based authentication with user isolation
- **Chat History** - Save and manage conversation history with editable titles
- **Async Processing** - Background task processing with automatic retry logic
- **Multi-language Support** - AI responds in English by default, with support for other languages
- **Usage Dashboard** - Track your documents and chat statistics
- **Modern UI** - Beautiful, responsive interface built with Next.js and Tailwind CSS

## Architecture

```
┌─────────┐
│  User   │
└────┬────┘
     │
     ▼
┌──────────────────────────────────────────┐
│   Frontend (Next.js)                     │
│   - React Components                     │
│   - TanStack Query                       │
│   - Tailwind CSS                         │
└──────────────┬───────────────────────────┘
               │ HTTP/REST
               ▼
┌──────────────────────────────────────────┐
│   Backend API (FastAPI)                  │
│   - JWT Authentication                   │
│   - Background Tasks                     │
│   - Retry Logic                          │
└──┬────────┬──────────┬───────────────────┘
   │        │          │
   ▼        ▼          ▼
┌─────┐  ┌──────────┐  ┌──────────────┐
│ DB  │  │ ChromaDB │  │ LLM Services │
│(PG) │  │ (Vector) │  │ AWS Bedrock  │
└─────┘  └──────────┘  │ OpenAI       │
                       └──────────────┘
```

## Quick Start

### Prerequisites

- Docker and Docker Compose
- AWS account (for Bedrock) or OpenAI API key
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai-knowledge-assistant
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your credentials:
   ```env
   # Database
   POSTGRES_DB=knowledge_db
   POSTGRES_USER=postgres
   POSTGRES_PASSWORD=your_secure_password
   DATABASE_URL=postgresql://postgres:your_secure_password@db:5432/knowledge_db
   
   # JWT Secret (generate a secure random string)
   SECRET_KEY=your_secret_key_here
   
   # AWS Bedrock (optional)
   AWS_ACCESS_KEY_ID=your_aws_access_key
   AWS_SECRET_ACCESS_KEY=your_aws_secret_key
   AWS_REGION=us-east-1
   
   # OpenAI (optional - alternative to AWS)
   OPENAI_API_KEY=your_openai_api_key
   ```

3. **Start the application**
   ```bash
   docker-compose up --build
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

### First Time Setup

1. Create an account at http://localhost:3000/login
2. Upload your first PDF document
3. Start asking questions!

## Technology Stack

### Backend
- **FastAPI** - Modern, fast Python web framework
- **SQLAlchemy** - SQL toolkit and ORM
- **Alembic** - Database migration tool
- **LangChain** - LLM application framework
- **ChromaDB** - Vector database for embeddings
- **PostgreSQL** - Relational database
- **Tenacity** - Retry library with exponential backoff
- **PyPDF** - PDF parsing
- **Pytest** - Testing framework (21/21 tests passing)

### Frontend
- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS framework
- **TanStack Query** - Powerful data synchronization
- **Axios** - HTTP client with interceptors

### AI/ML
- **AWS Bedrock** - Nova Micro for chat, Titan for embeddings
- **OpenAI** - Alternative embedding provider
- **LangChain** - RAG orchestration

## Development

### Running Tests

```bash
# Backend tests
docker-compose run --rm api python -m pytest tests/ -v

# With coverage
docker-compose run --rm api python -m pytest tests/ --cov=app
```

### Database Migrations

```bash
# Create a new migration
docker-compose run --rm api alembic revision --autogenerate -m "description"

# Apply migrations
docker-compose run --rm api alembic upgrade head

# Rollback
docker-compose run --rm api alembic downgrade -1
```

### Project Structure

```
ai-knowledge-assistant/
├── backend/              # FastAPI application
│   ├── app/
│   │   ├── api/         # API endpoints
│   │   ├── core/        # Config, database, security
│   │   ├── models/      # SQLAlchemy models
│   │   ├── schemas/     # Pydantic schemas
│   │   ├── services/    # Business logic
│   │   └── alembic/     # Database migrations
│   └── tests/           # Pytest tests
├── frontend/            # Next.js application
│   ├── app/            # Pages (App Router)
│   ├── components/     # React components
│   ├── contexts/       # React contexts
│   └── lib/            # Utilities
├── docs/               # Documentation
└── docker-compose.yml  # Container orchestration
```

## Key Features Explained

### RAG (Retrieval-Augmented Generation)

The application uses RAG to provide accurate answers:

1. **Document Ingestion**: PDFs are parsed and split into chunks
2. **Embedding Generation**: Each chunk is converted to a vector embedding
3. **Storage**: Embeddings are stored in ChromaDB with metadata
4. **Retrieval**: When a question is asked, relevant chunks are retrieved using similarity search
5. **Generation**: Retrieved context + question are sent to the LLM for answer generation

### Async Background Processing

Chat prompts are processed asynchronously:

1. User sends a question → API returns immediately with `status: "pending"`
2. Background task processes the question with retry logic (up to 3 attempts)
3. Frontend polls every 2 seconds until `status: "completed"` or `"failed"`
4. User sees real-time updates as the answer becomes available

### User Isolation

- Each user has their own ChromaDB collection
- Users can only access their own documents and chats
- JWT tokens ensure secure authentication

## API Documentation

Once the application is running, visit http://localhost:8000/docs for interactive API documentation (Swagger UI).

### Key Endpoints

- `POST /auth/signup` - Create a new account
- `POST /auth/login` - Login and get JWT token
- `POST /api/upload` - Upload a PDF document
- `GET /api/documents` - List user's documents
- `DELETE /api/documents/{id}` - Delete a document
- `POST /api/ask` - Ask a question (returns pending prompt)
- `GET /api/chat/history` - Get chat history
- `PUT /api/chat/history/{id}` - Update chat title

## Testing

The project includes comprehensive unit tests:

- **21/21 tests passing**
- API endpoint tests
- Service layer tests with mocked LLM
- Retry logic tests
- Authentication tests

## Security

- JWT-based authentication
- Bcrypt password hashing
- User data isolation
- SQL injection prevention via ORM
- Input validation with Pydantic
- CORS middleware configured

## Roadmap

- [ ] Support for more document formats (DOCX, TXT, Markdown)
- [ ] Conversation memory (multi-turn context)
- [ ] Document versioning
- [ ] Collaborative workspaces
- [ ] Advanced search and filtering
- [ ] API rate limiting
- [ ] Production deployment guide
- [ ] Monitoring and observability

## License

This project is licensed under the GPL-3.0 License - see the [LICENSE](LICENSE) file for details.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Support

For questions or issues, please open an issue on GitHub.

## Acknowledgments

- Built with [FastAPI](https://fastapi.tiangolo.com/)
- Powered by [LangChain](https://www.langchain.com/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Vector storage by [ChromaDB](https://www.trychroma.com/)

---

**Note**: For detailed architecture documentation, see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
