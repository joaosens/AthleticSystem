# Athletic System — Deterministic Bio-Intelligence & Progression HUD

Athletic System is a performance engineering platform that bridges physiological telemetry, workout programming, and deterministic gamification. Designed around an "Obsidian HUD" tactical aesthetic, it replaces subjective training logs with zero-I/O mathematical engines calculating energy expenditure, estimated one-rep maximums ($e1RM$), relative strength coefficients, and tier-based progression without emotional bias.

---

## System Architecture

The platform enforces a strict separation between domain computation, presentation, and persistence tiers:

```
├── backend/
│   ├── app/
│   │   ├── engines/       # Pure deterministic algorithms (Zero I/O: Nutrition, Performance, XP, Feasibility)
│   │   ├── routers/       # REST endpoints (Athletes, Workouts, Check-ins, Goals)
│   │   ├── models.py      # SQLAlchemy 2.0 ORM domain declarations
│   │   ├── schemas.py     # Pydantic v2 structural validation contracts
│   │   ├── database.py    # Auto-fallback session factory & dual-layer Redis/memory cache
│   │   └── config.py      # Dynamic environment & database dial-in
│   └── tests/             # End-to-end API & pure mathematical unit tests
├── frontend/
│   ├── src/
│   │   ├── components/    # Tactical HUD interfaces & Recharts telemetry
│   │   ├── api.ts         # Query orchestrator with mirror calculations
│   │   └── main.tsx       # React 19 entrypoint
└── docker-compose.yml     # PostgreSQL 16 & Redis 7 infrastructure orchestration
```

### Deterministic Domain Engines (`backend/app/engines/`)

All algorithmic logic runs as isolated, side-effect-free pure functions:
- **Nutrition Engine**: Mifflin-St Jeor BMR calculation with activity scale factors, deficit floors, and dynamic macronutrient partitioning.
- **Performance Engine**: Multi-rep $e1RM$ calculations using validated biometric strength models, tonnage tracking, and relative strength ratios (normalized to bodyweight).
- **Progression & Gamification Engine**: Deterministic XP curves, level thresholds, and rank assignments ranging from Bronze III to Legendary I based on strict physical output thresholds.
- **Goal Viability Engine**: Linear/exponential checkpoint validation evaluating athlete capacity against weekly progression velocity (`Alta`, `Moderada`, `Agressiva`, `Inviável`).

---

## Tech Stack

### Backend Infrastructure
- **Framework:** FastAPI (Python 3.12+)
- **Data Layer:** SQLAlchemy 2.0 with Alembic schema migrations
- **Database:** PostgreSQL 16 (production/Docker) with automatic fallback to SQLite for zero-setup local execution
- **Caching:** Redis 7 with an automatic in-memory degraded fallback cache client
- **Validation:** Pydantic v2 schemas mirroring the TypeScript client model
- **Testing:** Pytest with ephemeral test fixtures and isolated SQLite storage

### Frontend Client
- **Core:** React 19, TypeScript 5.8, Vite 6
- **State & Data Fetching:** TanStack React Query v5
- **Styling:** Tailwind CSS v4, `@fontsource-variable/jetbrains-mono`, `@fontsource-variable/space-grotesk`
- **Telemetry Visualization:** Recharts
- **Icons:** Lucide React

---

## Getting Started

### Prerequisites
- Docker & Docker Compose
- Python 3.12+
- Node.js 20+ and npm / pnpm

### 1. Infrastructure Services

Start local PostgreSQL and Redis containers:

```bash
docker compose up -d
```

### 2. Backend Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Run database migrations
alembic upgrade head

# Start API server
uvicorn app.main:app --reload --port 8000
```

*The API automatically seeds a default athlete profile on startup and will run in fallback SQLite mode if PostgreSQL is unreachable.*

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The HUD interface will be accessible at `http://localhost:5173`, proxying `/api` calls directly to the FastAPI instance at `http://127.0.0.1:8000`.

### 4. Running Verification Tests

```bash
cd backend
pytest -v
```