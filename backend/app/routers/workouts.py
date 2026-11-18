"""Workout set logging router powered by Performance & Ranking engines."""

from datetime import UTC, date, datetime
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import cache_client, get_db
from app.engines import ALGO_VERSION
from app.engines.performance import calculate_e1rm, calculate_volume
from app.engines.ranking import (
    EXERCISE_MAP,
    RANK_META,
    RankClassification,
    classify_exercise_rank,
)
from app.models import (
    DomainEventModel,
    WorkoutSessionModel,
    WorkoutSetModel,
)
from app.routers.athlete import (
    DEFAULT_ATHLETE_ID,
    STATE_CACHE_KEY,
    ensure_default_athlete,
)
from app.schemas import (
    ExerciseDefinitionSchema,
    LogSetRequest,
    LogSetResponse,
    RankClassificationSchema,
    WorkoutSetSchema,
)

router = APIRouter(prefix="/workouts", tags=["workouts"])


def _rank_to_schema(rank: RankClassification) -> RankClassificationSchema:
    return RankClassificationSchema(
        tier=rank.tier,
        tierName=rank.tier_name,
        division=rank.division,
        label=rank.label,
        color=rank.color,
        progressPct=rank.progress_pct,
        normalizedScore=rank.normalized_score,
        relativeStrength=rank.relative_strength,
        e1rm=rank.e1rm,
        nextMilestoneLabel=rank.next_milestone_label,
        e1rmToNextTier=rank.e1rm_to_next_tier,
    )


@router.post("/sets", response_model=LogSetResponse)
def log_workout_set(
    payload: LogSetRequest,
    db: Session = Depends(get_db),
) -> LogSetResponse:
    exercise = EXERCISE_MAP.get(payload.exerciseId)
    if exercise is None:
        raise HTTPException(status_code=404, detail="Exercício não encontrado no catálogo.")

    athlete = ensure_default_athlete(db)
    now_iso = datetime.now(UTC).isoformat().replace("+00:00", "Z")
    today_str = date.today().isoformat()

    prev_best_stmt = (
        select(func.max(WorkoutSetModel.e1rm))
        .join(WorkoutSessionModel, WorkoutSetModel.session_id == WorkoutSessionModel.id)
        .where(
            WorkoutSessionModel.athlete_id == DEFAULT_ATHLETE_ID,
            WorkoutSetModel.exercise_id == payload.exerciseId,
        )
    )
    previous_best = float(db.scalar(prev_best_stmt) or 0.0)

    old_rank = classify_exercise_rank(
        previous_best,
        athlete.weight_kg,
        athlete.sex,  # type: ignore[arg-type]
        exercise.id,
    )

    new_e1rm = calculate_e1rm(payload.weightKg, payload.reps)
    new_volume = calculate_volume(payload.weightKg, payload.reps)
    is_pr = new_e1rm > previous_best
    effective_best = max(previous_best, new_e1rm)

    new_rank = classify_exercise_rank(
        effective_best,
        athlete.weight_kg,
        athlete.sex,  # type: ignore[arg-type]
        exercise.id,
    )

    old_order = int(RANK_META[old_rank.tier]["order"])  # type: ignore[arg-type]
    new_order = int(RANK_META[new_rank.tier]["order"])  # type: ignore[arg-type]
    rank_up = (
        previous_best > 0
        and (new_rank.tier != old_rank.tier or new_rank.division != old_rank.division)
        and (
            new_order > old_order
            or (new_rank.tier == old_rank.tier and new_rank.progress_pct > old_rank.progress_pct)
        )
    )

    existing_session = db.scalar(
        select(WorkoutSessionModel).where(
            WorkoutSessionModel.athlete_id == DEFAULT_ATHLETE_ID,
            WorkoutSessionModel.date == today_str,
        )
    )
    session_new = existing_session is None
    if existing_session is None:
        existing_session = WorkoutSessionModel(
            id=f"w-{uuid4().hex[:10]}",
            athlete_id=DEFAULT_ATHLETE_ID,
            date=today_str,
            label=f"Sessão Tática · {exercise.muscle_group}",
        )
        db.add(existing_session)
        db.flush()

    set_row = WorkoutSetModel(
        id=f"set-{uuid4().hex[:12]}",
        session_id=existing_session.id,
        exercise_id=exercise.id,
        weight_kg=payload.weightKg,
        reps=payload.reps,
        e1rm=new_e1rm,
        volume=new_volume,
        algo_version=ALGO_VERSION,
        created_at=now_iso,
    )
    db.add(set_row)

    xp_gained = (
        5
        + (25 if session_new else 0)
        + (50 if (is_pr and previous_best > 0) else 0)
        + (120 if rank_up else 0)
    )

    if rank_up:
        athlete.bonus_xp += 120
        athlete.updated_at = now_iso

    db.add(
        DomainEventModel(
            id=f"ev-{uuid4().hex[:10]}",
            athlete_id=DEFAULT_ATHLETE_ID,
            event_type="SET_LOGGED",
            algo_version=ALGO_VERSION,
            payload_json={
                "exerciseId": exercise.id,
                "weightKg": payload.weightKg,
                "reps": payload.reps,
                "e1rm": new_e1rm,
                "xpGained": xp_gained,
            },
            created_at=now_iso,
        )
    )
    if is_pr and previous_best > 0:
        db.add(
            DomainEventModel(
                id=f"ev-{uuid4().hex[:10]}",
                athlete_id=DEFAULT_ATHLETE_ID,
                event_type="PR_ACHIEVED",
                algo_version=ALGO_VERSION,
                payload_json={
                    "exerciseId": exercise.id,
                    "previousBestE1RM": previous_best,
                    "newE1RM": new_e1rm,
                },
                created_at=now_iso,
            )
        )
    if rank_up:
        db.add(
            DomainEventModel(
                id=f"ev-{uuid4().hex[:10]}",
                athlete_id=DEFAULT_ATHLETE_ID,
                event_type="RANK_UP",
                algo_version=ALGO_VERSION,
                payload_json={
                    "exerciseId": exercise.id,
                    "from": old_rank.label,
                    "to": new_rank.label,
                },
                created_at=now_iso,
            )
        )

    db.commit()
    cache_client.invalidate(STATE_CACHE_KEY)

    return LogSetResponse(
        set=WorkoutSetSchema(
            id=set_row.id,
            exerciseId=set_row.exercise_id,
            weightKg=set_row.weight_kg,
            reps=set_row.reps,
            e1rm=set_row.e1rm,
            volume=set_row.volume,
            createdAt=set_row.created_at,
        ),
        xpGained=xp_gained,
        isPR=is_pr,
        previousBestE1RM=previous_best,
        rankUp=rank_up,
        oldRank=_rank_to_schema(old_rank),
        newRank=_rank_to_schema(new_rank),
        sessionNew=session_new,
        exercise=ExerciseDefinitionSchema(
            id=exercise.id,
            name=exercise.name,
            muscleGroup=exercise.muscle_group,
            secondaryMuscles=list(exercise.secondary_muscles),
            category=exercise.category,
            limbZone=exercise.limb_zone,
            standardFactor=exercise.standard_factor,
            equipment=exercise.equipment,
        ),
    )
