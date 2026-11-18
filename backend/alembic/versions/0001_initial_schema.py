"""Initial schema for Athletic System.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-11-18
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, Sequence[str], None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "athletes",
        sa.Column("id", sa.String(length=64), primary_key=True),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("age", sa.Integer(), nullable=False),
        sa.Column("height_cm", sa.Float(), nullable=False),
        sa.Column("weight_kg", sa.Float(), nullable=False),
        sa.Column("sex", sa.String(length=16), nullable=False),
        sa.Column("activity_factor", sa.Float(), nullable=False),
        sa.Column("goal", sa.String(length=24), nullable=False),
        sa.Column("target_sessions_per_week", sa.Integer(), nullable=False, server_default="4"),
        sa.Column("sound_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("bonus_xp", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.String(length=40), nullable=False),
        sa.Column("updated_at", sa.String(length=40), nullable=False),
    )

    op.create_table(
        "workout_sessions",
        sa.Column("id", sa.String(length=64), primary_key=True),
        sa.Column(
            "athlete_id",
            sa.String(length=64),
            sa.ForeignKey("athletes.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("date", sa.String(length=16), nullable=False),
        sa.Column("label", sa.String(length=160), nullable=False),
    )
    op.create_index("ix_workout_sessions_athlete_id", "workout_sessions", ["athlete_id"])
    op.create_index("ix_workout_sessions_date", "workout_sessions", ["date"])

    op.create_table(
        "workout_sets",
        sa.Column("id", sa.String(length=64), primary_key=True),
        sa.Column(
            "session_id",
            sa.String(length=64),
            sa.ForeignKey("workout_sessions.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("exercise_id", sa.String(length=64), nullable=False),
        sa.Column("weight_kg", sa.Float(), nullable=False),
        sa.Column("reps", sa.Integer(), nullable=False),
        sa.Column("e1rm", sa.Float(), nullable=False),
        sa.Column("volume", sa.Integer(), nullable=False),
        sa.Column("algo_version", sa.String(length=16), nullable=False, server_default="1.0.0"),
        sa.Column("created_at", sa.String(length=40), nullable=False),
    )
    op.create_index("ix_workout_sets_session_id", "workout_sets", ["session_id"])
    op.create_index("ix_workout_sets_exercise_id", "workout_sets", ["exercise_id"])

    op.create_table(
        "strength_goals",
        sa.Column("id", sa.String(length=64), primary_key=True),
        sa.Column(
            "athlete_id",
            sa.String(length=64),
            sa.ForeignKey("athletes.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("exercise_id", sa.String(length=64), nullable=False),
        sa.Column("baseline_e1rm", sa.Float(), nullable=False),
        sa.Column("target_e1rm", sa.Float(), nullable=False),
        sa.Column("weeks", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.String(length=16), nullable=False),
        sa.Column("feasibility", sa.String(length=24), nullable=False),
        sa.Column("weekly_pct_required", sa.Float(), nullable=False),
        sa.Column("checkpoints_json", sa.JSON(), nullable=False),
    )
    op.create_index("ix_strength_goals_athlete_id", "strength_goals", ["athlete_id"])

    op.create_table(
        "weekly_checkins",
        sa.Column("id", sa.String(length=64), primary_key=True),
        sa.Column(
            "athlete_id",
            sa.String(length=64),
            sa.ForeignKey("athletes.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("date", sa.String(length=16), nullable=False),
        sa.Column("weight_kg", sa.Float(), nullable=False),
        sa.Column("avg_daily_calories", sa.Integer(), nullable=False),
        sa.Column("sessions_completed", sa.Integer(), nullable=False),
        sa.Column("recovery_score", sa.Integer(), nullable=False),
        sa.Column("verdict_lines_json", sa.JSON(), nullable=False),
        sa.Column("suggested_calorie_delta", sa.Integer(), nullable=False, server_default="0"),
    )
    op.create_index("ix_weekly_checkins_athlete_id", "weekly_checkins", ["athlete_id"])
    op.create_index("ix_weekly_checkins_date", "weekly_checkins", ["date"])

    op.create_table(
        "domain_events",
        sa.Column("id", sa.String(length=64), primary_key=True),
        sa.Column(
            "athlete_id",
            sa.String(length=64),
            sa.ForeignKey("athletes.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("event_type", sa.String(length=48), nullable=False),
        sa.Column("algo_version", sa.String(length=16), nullable=False, server_default="1.0.0"),
        sa.Column("payload_json", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.String(length=40), nullable=False),
    )
    op.create_index("ix_domain_events_athlete_id", "domain_events", ["athlete_id"])
    op.create_index("ix_domain_events_event_type", "domain_events", ["event_type"])


def downgrade() -> None:
    op.drop_table("domain_events")
    op.drop_table("weekly_checkins")
    op.drop_table("strength_goals")
    op.drop_table("workout_sets")
    op.drop_table("workout_sessions")
    op.drop_table("athletes")
