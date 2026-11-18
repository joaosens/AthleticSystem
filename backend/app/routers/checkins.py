"""Weekly biometric check-in router."""

from datetime import UTC, date, datetime
from uuid import uuid4

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import cache_client, get_db
from app.engines import ALGO_VERSION
from app.engines.nutrition import calculate_nutrition_plan
from app.engines.progression import detect_system_alerts, evaluate_checkin_verdict
from app.engines.ranking import SetRecordView
from app.models import (
    DomainEventModel,
    WeeklyCheckinModel,
    WorkoutSessionModel,
    WorkoutSetModel,
)
from app.routers.athlete import (
    DEFAULT_ATHLETE_ID,
    STATE_CACHE_KEY,
    ensure_default_athlete,
)
from app.schemas import SubmitCheckinRequest, WeeklyCheckinSchema

router = APIRouter(prefix="/checkins", tags=["checkins"])


@router.post("", response_model=WeeklyCheckinSchema)
def submit_weekly_checkin(
    payload: SubmitCheckinRequest,
    db: Session = Depends(get_db),
) -> WeeklyCheckinSchema:
    athlete = ensure_default_athlete(db)
    now_iso = datetime.now(UTC).isoformat().replace("+00:00", "Z")
    today_str = date.today().isoformat()

    prev_checkin = db.scalar(
        select(WeeklyCheckinModel)
        .where(WeeklyCheckinModel.athlete_id == DEFAULT_ATHLETE_ID)
        .order_by(WeeklyCheckinModel.date.desc(), WeeklyCheckinModel.id.desc())
        .limit(1)
    )
    previous_weight = prev_checkin.weight_kg if prev_checkin is not None else None

    athlete.weight_kg = payload.weightKg
    athlete.updated_at = now_iso

    nutrition = calculate_nutrition_plan(
        weight_kg=athlete.weight_kg,
        height_cm=athlete.height_cm,
        age=athlete.age,
        sex=athlete.sex,  # type: ignore[arg-type]
        activity_factor=athlete.activity_factor,
        goal=athlete.goal,  # type: ignore[arg-type]
    )

    set_rows = db.execute(
        select(WorkoutSetModel.exercise_id, WorkoutSetModel.e1rm, WorkoutSessionModel.date)
        .join(WorkoutSessionModel, WorkoutSetModel.session_id == WorkoutSessionModel.id)
        .where(WorkoutSessionModel.athlete_id == DEFAULT_ATHLETE_ID)
    ).all()
    set_views = [
        SetRecordView(exercise_id=row[0], e1rm=row[1], session_date=row[2])
        for row in set_rows
    ]

    alerts = detect_system_alerts(
        sets=set_views,
        weight_kg=athlete.weight_kg,
        sex=athlete.sex,  # type: ignore[arg-type]
        target_sessions_per_week=athlete.target_sessions_per_week,
        nutrition=nutrition,
    )
    has_plateau = any(a["tag"] == "DESACELERAÇÃO DETECTADA" for a in alerts)

    verdict_lines, suggested_delta = evaluate_checkin_verdict(
        previous_weight_kg=previous_weight,
        new_weight_kg=payload.weightKg,
        avg_daily_calories=payload.avgDailyCalories,
        sessions_completed=payload.sessionsCompleted,
        recovery_score=payload.recoveryScore,
        goal=athlete.goal,  # type: ignore[arg-type]
        target_sessions_per_week=athlete.target_sessions_per_week,
        nutrition=nutrition,
        has_plateau=has_plateau,
    )

    checkin = WeeklyCheckinModel(
        id=f"c-{uuid4().hex[:10]}",
        athlete_id=DEFAULT_ATHLETE_ID,
        date=today_str,
        weight_kg=payload.weightKg,
        avg_daily_calories=payload.avgDailyCalories,
        sessions_completed=payload.sessionsCompleted,
        recovery_score=payload.recoveryScore,
        verdict_lines_json=verdict_lines,
        suggested_calorie_delta=suggested_delta,
    )
    db.add(checkin)
    db.add(
        DomainEventModel(
            id=f"ev-{uuid4().hex[:10]}",
            athlete_id=DEFAULT_ATHLETE_ID,
            event_type="WEEKLY_CHECKIN",
            algo_version=ALGO_VERSION,
            payload_json={
                "checkinId": checkin.id,
                "weightKg": payload.weightKg,
                "avgDailyCalories": payload.avgDailyCalories,
                "suggestedCalorieDelta": suggested_delta,
            },
            created_at=now_iso,
        )
    )
    db.commit()
    cache_client.invalidate(STATE_CACHE_KEY)

    return WeeklyCheckinSchema(
        id=checkin.id,
        date=checkin.date,
        weightKg=checkin.weight_kg,
        avgDailyCalories=checkin.avg_daily_calories,
        sessionsCompleted=checkin.sessions_completed,
        recoveryScore=checkin.recovery_score,
        verdictLines=list(checkin.verdict_lines_json),
        suggestedCalorieDelta=checkin.suggested_calorie_delta,
    )
