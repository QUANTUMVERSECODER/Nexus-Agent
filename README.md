# HELIX — Hybrid Execution & Learning Intelligence eXperience

**Autonomous AI agents for web research & complex tasks.** Give HELIX a goal, and it plans, browses, extracts data, and delivers a structured report — all autonomously.

## Architecture

```
┌─────────────┐     ┌──────────────────────────────────────────────┐
│   Frontend   │────▶│               Backend (FastAPI)              │
│  (Next.js)   │◀────│                                              │
│              │ SSE │  ┌──────────┐  ┌──────────┐  ┌───────────┐  │
│  Dashboard   │     │  │ Planner  │─▶│ Browser  │─▶│   Data    │  │
│  Task Create │     │  │  Agent   │  │  Agent   │  │  Agent    │  │
│  Task Detail │     │  └──────────┘  └──────────┘  └───────────┘  │
│  History     │     │       │                            │         │
│  Settings    │     │       ▼                            ▼         │
│              │     │  ┌──────────┐              ┌───────────┐    │
│              │     │  │   LLM    │              │ Analysis  │    │
│              │     │  │ (Groq)   │              │  Agent    │    │
│              │     │  └──────────┘              └───────────┘    │
│              │     │                                              │
│              │     │  ┌──────────┐  ┌──────────┐  ┌───────────┐  │
│              │     │  │ Postgres │  │  Redis   │  │  Celery   │  │
│              │     │  │   (DB)   │  │ (Queue)  │  │ (Worker)  │  │
│              │     │  └──────────┘  └──────────┘  └───────────┘  │
└─────────────┘     └──────────────────────────────────────────────┘
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15, React 19, Tailwind CSS, Framer Motion, Recharts, shadcn/ui |
| Backend | FastAPI, SQLAlchemy (async), Celery, Redis |
| AI/LLM | Groq API (Llama / Mixtral) |
| Browser | Playwright (headless automation) |
| Database | PostgreSQL (via asyncpg) |
| Auth | JWT (bcrypt + PyJWT) |

## Agent Pipeline

When a user creates a task, NexusAgent runs this pipeline:

1. **Planner Agent** — Decomposes the goal into sequential steps using LLM
2. **Browser Agent** — Searches the web and fetches page content via Playwright
3. **Data Agent** — Extracts structured data (products, text blocks) from HTML
4. **Analysis Agent** — Synthesizes findings into summary + recommendation via LLM

Each step is tracked in the database and streamed to the frontend via SSE.

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- PostgreSQL
- Redis

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Backend

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env  # Fill in your credentials
uvicorn app.main:app --reload
```

### Environment Variables

```env
# Backend (.env)
DATABASE_URL=postgresql+asyncpg://user:pass@localhost:5432/nexusagent
REDIS_URL=redis://localhost:6379/0
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama3-70b-8192
JWT_SECRET=your_jwt_secret
CORS_ORIGINS=["http://localhost:3000"]
```

## Project Structure

```
NexusAgent/
├── frontend/
│   └── src/
│       ├── app/              # Next.js pages (dashboard, history, settings, tasks)
│       ├── components/       # UI components (layout, dashboard, ui)
│       ├── lib/              # API client, utilities
│       └── stores/           # Zustand state (auth)
│
├── backend/
│   └── app/
│       ├── agents/           # AI agents (planner, browser, data, analysis)
│       ├── api/              # FastAPI routes (auth, tasks, agents)
│       ├── core/             # Config, security, logging
│       ├── models/           # SQLAlchemy models (User, Task, TaskStep, TaskResult)
│       ├── schemas/          # Pydantic request/response schemas
│       ├── services/         # Business logic (LLM, automation, task pipeline)
│       └── workers/          # Celery task workers
│
├── docker-compose.yml
└── README.md
```

## License

MIT
