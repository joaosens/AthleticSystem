"""FastAPI entrypoint registering Athletic System routers and database lifecycle."""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, SessionLocal, engine
from app.engines import ALGO_VERSION
from app.routers import athlete, checkins, goals, workouts


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        athlete.ensure_default_athlete(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Athletic System API",
    version=ALGO_VERSION,
    description="API modular determinística para performance atlética, nutrição e rankings.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(athlete.router, prefix="/api")
app.include_router(workouts.router, prefix="/api")
app.include_router(goals.router, prefix="/api")
app.include_router(checkins.router, prefix="/api")
