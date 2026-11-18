"""SQLAlchemy 2.0 session management and Redis cache with memory fallback."""

from collections.abc import Generator
import json
import time
from typing import Any

import redis
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


def _build_engine(db_url: str):
    kwargs: dict[str, Any] = {"pool_pre_ping": True}
    if db_url.startswith("sqlite"):
        kwargs["connect_args"] = {"check_same_thread": False}
    return create_engine(db_url, **kwargs)


settings = get_settings()
engine = _build_engine(settings.effective_database_url)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Declarative base for all Athletic System ORM models."""


def get_db() -> Generator[Session, None, None]:
    """Yield a database session per HTTP request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class CacheClient:
    """Thin cache wrapper using Redis when available and local dict fallback otherwise."""

    def __init__(self, redis_url: str) -> None:
        self._redis_url = redis_url
        self._memory: dict[str, tuple[float, str]] = {}
        self._client: redis.Redis | None = None
        self._redis_checked_at = 0.0
        self._redis_available = False

    def _probe_redis(self) -> redis.Redis | None:
        now = time.monotonic()
        if now - self._redis_checked_at < 5.0:
            return self._client if self._redis_available else None

        self._redis_checked_at = now
        try:
            client = redis.Redis.from_url(
                self._redis_url,
                decode_responses=True,
                socket_connect_timeout=0.2,
                socket_timeout=0.2,
            )
            client.ping()
            self._client = client
            self._redis_available = True
            return client
        except Exception:
            self._client = None
            self._redis_available = False
            return None

    def is_redis_live(self) -> bool:
        return self._probe_redis() is not None

    def get_json(self, key: str) -> Any | None:
        client = self._probe_redis()
        if client is not None:
            try:
                raw = client.get(key)
                return json.loads(raw) if isinstance(raw, str) else None
            except Exception:
                pass
        entry = self._memory.get(key)
        if not entry:
            return None
        expires_at, raw = entry
        if time.monotonic() > expires_at:
            self._memory.pop(key, None)
            return None
        return json.loads(raw)

    def set_json(self, key: str, value: Any, ttl_seconds: int = 60) -> None:
        raw = json.dumps(value)
        client = self._probe_redis()
        if client is not None:
            try:
                client.setex(key, ttl_seconds, raw)
                return
            except Exception:
                pass
        self._memory[key] = (time.monotonic() + ttl_seconds, raw)

    def invalidate(self, key: str) -> None:
        self._memory.pop(key, None)
        client = self._probe_redis()
        if client is not None:
            try:
                client.delete(key)
            except Exception:
                pass


cache_client = CacheClient(settings.redis_url)
