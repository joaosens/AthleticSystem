"""End-to-end API tests using FastAPI TestClient over an isolated temporary SQL database."""

from collections.abc import Generator
from pathlib import Path

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker

from app.database import Base, cache_client, get_db
from app.main import app
from app.models import DomainEventModel
from app.routers.athlete import STATE_CACHE_KEY, ensure_default_athlete


@pytest.fixture()
def api_client(tmp_path: Path) -> Generator[tuple[TestClient, sessionmaker[Session]], None, None]:
    db_file = tmp_path / "test_athletic.db"
    test_engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSession = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    with TestingSession() as db:
        ensure_default_athlete(db)

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    cache_client.invalidate(STATE_CACHE_KEY)
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as client:
        yield client, TestingSession
    app.dependency_overrides.clear()
    cache_client.invalidate(STATE_CACHE_KEY)
    test_engine.dispose()


def test_health_and_seeded_state(api_client: tuple[TestClient, sessionmaker[Session]]) -> None:
    client, _ = api_client
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["algoVersion"] == "1.0.0"

    state_res = client.get("/api/state")
    assert state_res.status_code == 200
    data = state_res.json()
    assert data["profile"]["name"] == "Lucas V."
    assert len(data["workouts"]) == 11
    assert len(data["goals"]) == 2
    assert len(data["checkins"]) == 5


def test_log_set_pr_rank_up_and_domain_events(
    api_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, SessionMaker = api_client

    # Baseline set without PR (Supino Reto best in seed is 90x6 -> 108.0 e1RM)
    normal = client.post(
        "/api/workouts/sets",
        json={"exerciseId": "bench-press-barbell", "weightKg": 85.0, "reps": 5},
    )
    assert normal.status_code == 200
    normal_body = normal.json()
    assert normal_body["isPR"] is False
    assert normal_body["xpGained"] == 30  # +25 session +5 set

    # PR + Rank Up set (100x6 -> 120.0 e1RM, jumps from Ouro to Platina)
    pr_res = client.post(
        "/api/workouts/sets",
        json={"exerciseId": "bench-press-barbell", "weightKg": 100.0, "reps": 6},
    )
    assert pr_res.status_code == 200
    pr_body = pr_res.json()
    assert pr_body["isPR"] is True
    assert pr_body["rankUp"] is True
    assert pr_body["newRank"]["tier"] == "platinum"
    assert pr_body["xpGained"] == 175  # +5 set +50 PR +120 rankUp

    with SessionMaker() as db:
        events = db.scalars(select(DomainEventModel.event_type)).all()
        assert "SET_LOGGED" in events
        assert "PR_ACHIEVED" in events
        assert "RANK_UP" in events


def test_goals_checkins_profile_and_reset_demo(
    api_client: tuple[TestClient, sessionmaker[Session]],
) -> None:
    client, _ = api_client

    # Create and delete goal
    goal_res = client.post(
        "/api/goals",
        json={"exerciseId": "deadlift", "targetE1RM": 180.0, "weeks": 12},
    )
    assert goal_res.status_code == 200
    goal = goal_res.json()
    assert len(goal["checkpoints"]) == 3

    del_res = client.delete(f"/api/goals/{goal['id']}")
    assert del_res.status_code == 204

    # Submit weekly check-in
    checkin_res = client.post(
        "/api/checkins",
        json={
            "weightKg": 81.7,
            "avgDailyCalories": 3080,
            "sessionsCompleted": 4,
            "recoveryScore": 4,
        },
    )
    assert checkin_res.status_code == 200
    assert len(checkin_res.json()["verdictLines"]) == 3

    # Update profile
    prof_res = client.patch(
        "/api/athlete/profile",
        json={"goal": "cutting", "soundEnabled": False},
    )
    assert prof_res.status_code == 200
    assert prof_res.json()["goal"] == "cutting"
    assert prof_res.json()["soundEnabled"] is False

    # Reset demo
    reset_res = client.post("/api/system/reset-demo")
    assert reset_res.status_code == 200
    assert reset_res.json()["profile"]["goal"] == "bulking"
    assert len(reset_res.json()["checkins"]) == 5
