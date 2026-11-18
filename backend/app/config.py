"""Application settings with Postgres auto-detection and SQLite local fallback."""

import os
import socket
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


def _is_tcp_open(host: str, port: int, timeout: float = 0.15) -> bool:
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


def resolve_database_url(configured_url: str | None) -> str:
    """Use explicit DATABASE_URL, reachable local Postgres, or fallback SQLite DB."""
    if configured_url and configured_url.strip():
        return configured_url.strip()
    if _is_tcp_open("127.0.0.1", 5432):
        return "postgresql+psycopg://athletic:athletic@127.0.0.1:5432/athletic_system"
    return "sqlite:///./athletic_system.db"


class Settings(BaseSettings):
    """Runtime environment settings."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = os.getenv("DATABASE_URL", "")
    redis_url: str = os.getenv("REDIS_URL", "redis://127.0.0.1:6379/0")

    @property
    def effective_database_url(self) -> str:
        return resolve_database_url(self.database_url)


@lru_cache
def get_settings() -> Settings:
    return Settings()
