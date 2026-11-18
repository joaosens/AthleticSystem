"""Centralized SQLAlchemy ORM models for Athletic System."""

from datetime import UTC, datetime

from sqlalchemy import Boolean, Float, ForeignKey, Integer, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def _utc_now_iso() -> str:
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")


class AthleteModel(Base):
    __tablename__ = "athletes"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default="default-athlete")
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    age: Mapped[int] = mapped_column(Integer, nullable=False)
    height_cm: Mapped[float] = mapped_column(Float, nullable=False)
    weight_kg: Mapped[float] = mapped_column(Float, nullable=False)
    sex: Mapped[str] = mapped_column(String(16), nullable=False)
    activity_factor: Mapped[float] = mapped_column(Float, nullable=False)
    goal: Mapped[str] = mapped_column(String(24), nullable=False)
    target_sessions_per_week: Mapped[int] = mapped_column(Integer, nullable=False, default=4)
    sound_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    bonus_xp: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[str] = mapped_column(String(40), nullable=False, default=_utc_now_iso)
    updated_at: Mapped[str] = mapped_column(String(40), nullable=False, default=_utc_now_iso)

    sessions: Mapped[list["WorkoutSessionModel"]] = relationship(
        back_populates="athlete",
        cascade="all, delete-orphan",
        order_by="WorkoutSessionModel.date",
    )
    goals: Mapped[list["StrengthGoalModel"]] = relationship(
        back_populates="athlete",
        cascade="all, delete-orphan",
        order_by="StrengthGoalModel.created_at.desc()",
    )
    checkins: Mapped[list["WeeklyCheckinModel"]] = relationship(
        back_populates="athlete",
        cascade="all, delete-orphan",
        order_by="WeeklyCheckinModel.date",
    )
    events: Mapped[list["DomainEventModel"]] = relationship(
        back_populates="athlete",
        cascade="all, delete-orphan",
        order_by="DomainEventModel.created_at",
    )


class WorkoutSessionModel(Base):
    __tablename__ = "workout_sessions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    athlete_id: Mapped[str] = mapped_column(ForeignKey("athletes.id", ondelete="CASCADE"), index=True)
    date: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    label: Mapped[str] = mapped_column(String(160), nullable=False)

    athlete: Mapped["AthleteModel"] = relationship(back_populates="sessions")
    sets: Mapped[list["WorkoutSetModel"]] = relationship(
        back_populates="session",
        cascade="all, delete-orphan",
        order_by="WorkoutSetModel.created_at",
    )


class WorkoutSetModel(Base):
    __tablename__ = "workout_sets"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    session_id: Mapped[str] = mapped_column(ForeignKey("workout_sessions.id", ondelete="CASCADE"), index=True)
    exercise_id: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    weight_kg: Mapped[float] = mapped_column(Float, nullable=False)
    reps: Mapped[int] = mapped_column(Integer, nullable=False)
    e1rm: Mapped[float] = mapped_column(Float, nullable=False)
    volume: Mapped[int] = mapped_column(Integer, nullable=False)
    algo_version: Mapped[str] = mapped_column(String(16), nullable=False, default="1.0.0")
    created_at: Mapped[str] = mapped_column(String(40), nullable=False, default=_utc_now_iso)

    session: Mapped["WorkoutSessionModel"] = relationship(back_populates="sets")


class StrengthGoalModel(Base):
    __tablename__ = "strength_goals"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    athlete_id: Mapped[str] = mapped_column(ForeignKey("athletes.id", ondelete="CASCADE"), index=True)
    exercise_id: Mapped[str] = mapped_column(String(64), nullable=False)
    baseline_e1rm: Mapped[float] = mapped_column(Float, nullable=False)
    target_e1rm: Mapped[float] = mapped_column(Float, nullable=False)
    weeks: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[str] = mapped_column(String(16), nullable=False)
    feasibility: Mapped[str] = mapped_column(String(24), nullable=False)
    weekly_pct_required: Mapped[float] = mapped_column(Float, nullable=False)
    checkpoints_json: Mapped[list[dict[str, float | int]]] = mapped_column(JSON, nullable=False)

    athlete: Mapped["AthleteModel"] = relationship(back_populates="goals")


class WeeklyCheckinModel(Base):
    __tablename__ = "weekly_checkins"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    athlete_id: Mapped[str] = mapped_column(ForeignKey("athletes.id", ondelete="CASCADE"), index=True)
    date: Mapped[str] = mapped_column(String(16), nullable=False, index=True)
    weight_kg: Mapped[float] = mapped_column(Float, nullable=False)
    avg_daily_calories: Mapped[int] = mapped_column(Integer, nullable=False)
    sessions_completed: Mapped[int] = mapped_column(Integer, nullable=False)
    recovery_score: Mapped[int] = mapped_column(Integer, nullable=False)
    verdict_lines_json: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    suggested_calorie_delta: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    athlete: Mapped["AthleteModel"] = relationship(back_populates="checkins")


class DomainEventModel(Base):
    __tablename__ = "domain_events"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    athlete_id: Mapped[str] = mapped_column(ForeignKey("athletes.id", ondelete="CASCADE"), index=True)
    event_type: Mapped[str] = mapped_column(String(48), nullable=False, index=True)
    algo_version: Mapped[str] = mapped_column(String(16), nullable=False, default="1.0.0")
    payload_json: Mapped[dict[str, object]] = mapped_column(JSON, nullable=False)
    created_at: Mapped[str] = mapped_column(String(40), nullable=False, default=_utc_now_iso)

    athlete: Mapped["AthleteModel"] = relationship(back_populates="events")
