"""Strength goals and checkpoints HTTP router."""

from datetime import UTC, date, datetime
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import cache_client, get_db
from app.engines import ALGO_VERSION
from app.engines.progression import evaluate_goal_feasibility, generate_goal_checkpoints
from app.engines.ranking import EXERCISE_MAP, classify_exercise_rank
from app.models import (
    DomainEventModel,
    StrengthGoalModel,
    WorkoutSessionModel,
    WorkoutSetModel,
)
from app.routers.athlete import (
    DEFAULT_ATHLETE_ID,
    STATE_CACHE_KEY,
    ensure_default_athlete,
)
from app.schemas import CreateGoalRequest, GoalCheckpointSchema, StrengthGoalSchema

router = APIRouter(prefix="/goals", tags=["goals"])


@router.post("", response_model=StrengthGoalSchema)
def create_strength_goal(
    payload: CreateGoalRequest,
    db: Session = Depends(get_db),
) -> StrengthGoalSchema:
    exercise = EXERCISE_MAP.get(payload.exerciseId)
    if exercise is None:
        raise HTTPException(status_code=404, detail="Exercício inválido.")

    athlete = ensure_default_athlete(db)
    best_stmt = (
        select(func.max(WorkoutSetModel.e1rm))
        .join(WorkoutSessionModel, WorkoutSetModel.session_id == WorkoutSessionModel.id)
        .where(
            WorkoutSessionModel.athlete_id == DEFAULT_ATHLETE_ID,
            WorkoutSetModel.exercise_id == payload.exerciseId,
        )
    )
    best_val = db.scalar(best_stmt)
    current_e1rm = float(best_val) if best_val else round(athlete.weight_kg * 0.6, 1)

    current_rank = classify_exercise_rank(
        current_e1rm,
        athlete.weight_kg,
        athlete.sex,  # type: ignore[arg-type]
        exercise.id,
    )
    weekly_pct, feasibility = evaluate_goal_feasibility(
        current_e1rm,
        payload.targetE1RM,
        payload.weeks,
        current_rank.tier,
    )
    checkpoints = generate_goal_checkpoints(current_e1rm, payload.targetE1RM, payload.weeks)

    today_str = date.today().isoformat()
    now_iso = datetime.now(UTC).isoformat().replace("+00:00", "Z")
    goal = StrengthGoalModel(
        id=f"g-{uuid4().hex[:10]}",
        athlete_id=DEFAULT_ATHLETE_ID,
        exercise_id=exercise.id,
        baseline_e1rm=current_e1rm,
        target_e1rm=payload.targetE1RM,
        weeks=payload.weeks,
        created_at=today_str,
        feasibility=feasibility,
        weekly_pct_required=weekly_pct,
        checkpoints_json=checkpoints,
    )
    db.add(goal)
    db.add(
        DomainEventModel(
            id=f"ev-{uuid4().hex[:10]}",
            athlete_id=DEFAULT_ATHLETE_ID,
            event_type="GOAL_CREATED",
            algo_version=ALGO_VERSION,
            payload_json={
                "goalId": goal.id,
                "exerciseId": exercise.id,
                "targetE1RM": payload.targetE1RM,
                "weeks": payload.weeks,
                "feasibility": feasibility,
            },
            created_at=now_iso,
        )
    )
    db.commit()
    cache_client.invalidate(STATE_CACHE_KEY)

    return StrengthGoalSchema(
        id=goal.id,
        exerciseId=goal.exercise_id,
        baselineE1RM=goal.baseline_e1rm,
        targetE1RM=goal.target_e1rm,
        weeks=goal.weeks,
        createdAt=goal.created_at,
        feasibility=goal.feasibility,  # type: ignore[arg-type]
        weeklyPctRequired=goal.weekly_pct_required,
        checkpoints=[GoalCheckpointSchema(**cp) for cp in goal.checkpoints_json],
    )


@router.delete("/{goal_id}", status_code=204)
def delete_strength_goal(
    goal_id: str,
    db: Session = Depends(get_db),
) -> Response:
    goal = db.get(StrengthGoalModel, goal_id)
    if goal is None or goal.athlete_id != DEFAULT_ATHLETE_ID:
        raise HTTPException(status_code=404, detail="Meta não encontrada.")
    db.delete(goal)
    db.commit()
    cache_client.invalidate(STATE_CACHE_KEY)
    return Response(status_code=204)
