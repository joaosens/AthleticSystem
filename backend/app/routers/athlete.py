"""Athlete profile, health check, system state hydration, and demo seed reset."""

from datetime import UTC, date, datetime, timedelta
from uuid import uuid4

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.config import get_settings
from app.database import cache_client, get_db
from app.engines import ALGO_VERSION
from app.engines.performance import calculate_e1rm, calculate_volume
from app.engines.progression import evaluate_goal_feasibility, generate_goal_checkpoints
from app.models import (
    AthleteModel,
    DomainEventModel,
    StrengthGoalModel,
    WeeklyCheckinModel,
    WorkoutSessionModel,
    WorkoutSetModel,
)
from app.schemas import (
    AthleteProfileSchema,
    GoalCheckpointSchema,
    HealthResponse,
    StrengthGoalSchema,
    SystemStateResponse,
    UpdateProfileRequest,
    WeeklyCheckinSchema,
    WorkoutSessionSchema,
    WorkoutSetSchema,
)

router = APIRouter(tags=["athlete"])

DEFAULT_ATHLETE_ID = "default-athlete"
STATE_CACHE_KEY = f"athletic_system_state:{DEFAULT_ATHLETE_ID}"


def _utc_now() -> str:
    return datetime.now(UTC).isoformat().replace("+00:00", "Z")


def _iso_days_ago(days_ago: int) -> str:
    return (date.today() - timedelta(days=days_ago)).isoformat()


def ensure_default_athlete(db: Session, *, reset: bool = False) -> AthleteModel:
    """Return existing default athlete or seed the realistic 6-week demo dataset."""
    existing = db.get(AthleteModel, DEFAULT_ATHLETE_ID)
    if existing is not None and not reset:
        return existing

    if existing is not None and reset:
        db.delete(existing)
        db.flush()

    now_iso = _utc_now()
    athlete = AthleteModel(
        id=DEFAULT_ATHLETE_ID,
        name="Lucas V.",
        age=26,
        height_cm=178.0,
        weight_kg=81.4,
        sex="male",
        activity_factor=1.55,
        goal="bulking",
        target_sessions_per_week=4,
        sound_enabled=True,
        bonus_xp=360,
        created_at=now_iso,
        updated_at=now_iso,
    )
    db.add(athlete)
    db.flush()

    seed_sessions: list[tuple[str, int, str, list[tuple[str, float, int]]]] = [
        ("w-1", 38, "Upper A · Força Empurrar/Puxar", [
            ("bench-press-barbell", 80.0, 6),
            ("bench-press-barbell", 82.5, 5),
            ("barbell-row", 72.5, 8),
            ("overhead-press", 50.0, 6),
            ("triceps-rope-pushdown", 35.0, 10),
        ]),
        ("w-2", 35, "Lower A · Base Agachamento", [
            ("barbell-squat", 112.5, 6),
            ("barbell-squat", 115.0, 6),
            ("romanian-deadlift", 100.0, 8),
            ("standing-calf-raise", 90.0, 12),
            ("cable-crunch", 45.0, 12),
        ]),
        ("w-3", 29, "Upper B · Densidade Dorsal & Ombro", [
            ("weighted-pullup", 90.0, 6),
            ("incline-dumbbell-press", 64.0, 8),
            ("barbell-row", 75.0, 8),
            ("lateral-raise-dumbbell", 24.0, 12),
            ("ez-bar-curl", 38.0, 10),
        ]),
        ("w-4", 24, "Lower B · Terra & Cadeia Posterior", [
            ("deadlift", 135.0, 5),
            ("barbell-squat", 116.5, 6),
            ("leg-press-45", 200.0, 10),
            ("seated-leg-curl", 60.0, 10),
        ]),
        ("w-5", 20, "Upper A · Progressão Supino", [
            ("bench-press-barbell", 85.0, 6),
            ("overhead-press", 52.5, 6),
            ("lat-pulldown", 75.0, 8),
            ("triceps-pushdown-bar", 42.5, 10),
            ("hammer-curl", 36.0, 10),
        ]),
        ("w-6", 16, "Lower A · Força Primária", [
            ("barbell-squat", 120.0, 5),
            ("leg-press-45", 210.0, 10),
            ("lying-leg-curl", 50.0, 10),
            ("cable-crunch", 50.0, 12),
        ]),
        ("w-7", 12, "Upper B · Pull & Press", [
            ("weighted-pullup", 92.5, 6),
            ("bench-press-barbell", 87.5, 6),
            ("barbell-row", 77.5, 8),
            ("face-pull", 30.0, 12),
        ]),
        ("w-8", 9, "Lower B · Terra & Quadríceps", [
            ("deadlift", 142.5, 5),
            ("barbell-squat", 115.0, 6),
            ("leg-extension", 75.0, 12),
            ("standing-calf-raise", 95.0, 12),
        ]),
        ("w-9", 5, "Upper A · Pico Supino", [
            ("bench-press-barbell", 90.0, 6),
            ("incline-dumbbell-press", 68.0, 8),
            ("overhead-press", 55.0, 6),
            ("seated-cable-row", 75.0, 10),
            ("triceps-rope-pushdown", 37.5, 10),
            ("barbell-curl", 40.0, 8),
        ]),
        ("w-10", 2, "Lower A · Monitoramento Agachamento", [
            ("barbell-squat", 117.5, 5),
            ("romanian-deadlift", 107.5, 8),
            ("leg-press-45", 220.0, 10),
            ("seated-leg-curl", 65.0, 10),
            ("hanging-leg-raise", 18.0, 12),
            ("standing-calf-raise", 100.0, 12),
        ]),
        ("w-11", 1, "Upper B · Volume Costas & Braços", [
            ("weighted-pullup", 95.0, 6),
            ("barbell-row", 80.0, 8),
            ("lateral-raise-dumbbell", 26.0, 12),
            ("ez-bar-curl", 40.0, 10),
            ("overhead-cable-extension", 35.0, 10),
        ]),
    ]

    set_counter = 1
    for sess_id, days_ago, label, sets_spec in seed_sessions:
        sess_date = _iso_days_ago(days_ago)
        session = WorkoutSessionModel(
            id=sess_id,
            athlete_id=DEFAULT_ATHLETE_ID,
            date=sess_date,
            label=label,
        )
        db.add(session)
        db.flush()
        for idx, (ex_id, weight_kg, reps) in enumerate(sets_spec):
            db.add(
                WorkoutSetModel(
                    id=f"s-{set_counter}",
                    session_id=sess_id,
                    exercise_id=ex_id,
                    weight_kg=weight_kg,
                    reps=reps,
                    e1rm=calculate_e1rm(weight_kg, reps),
                    volume=calculate_volume(weight_kg, reps),
                    algo_version=ALGO_VERSION,
                    created_at=f"{sess_date}T19:{idx:02d}:00.000Z",
                )
            )
            set_counter += 1

    bench_pct, bench_feas = evaluate_goal_feasibility(108.0, 118.0, 10, "gold")
    squat_pct, squat_feas = evaluate_goal_feasibility(140.0, 155.0, 12, "gold")
    db.add_all(
        [
            StrengthGoalModel(
                id="g-1",
                athlete_id=DEFAULT_ATHLETE_ID,
                exercise_id="bench-press-barbell",
                baseline_e1rm=108.0,
                target_e1rm=118.0,
                weeks=10,
                created_at=_iso_days_ago(10),
                feasibility=bench_feas,
                weekly_pct_required=bench_pct,
                checkpoints_json=generate_goal_checkpoints(108.0, 118.0, 10),
            ),
            StrengthGoalModel(
                id="g-2",
                athlete_id=DEFAULT_ATHLETE_ID,
                exercise_id="barbell-squat",
                baseline_e1rm=140.0,
                target_e1rm=155.0,
                weeks=12,
                created_at=_iso_days_ago(16),
                feasibility=squat_feas,
                weekly_pct_required=squat_pct,
                checkpoints_json=generate_goal_checkpoints(140.0, 155.0, 12),
            ),
        ]
    )

    seed_checkins = [
        ("c-1", 28, 80.2, 3020, 4, 4, [
            "BASE METABÓLICA ESTABELECIDA · Peso inicial de ciclo em 80.20 kg.",
            "ADERÊNCIA OPERACIONAL · 4/4 sessões e média de 3.020 kcal.",
            "PRONTIDÃO NEURAL · Recuperação 4/5 adequada para progressão.",
        ]),
        ("c-2", 21, 80.5, 3060, 4, 4, [
            "SUPERÁVIT CALIBRADO · Variação de +0.30 kg/sem dentro da zona de hipertrofia limpa.",
            "ADERÊNCIA OPERACIONAL · 4/4 sessões e média de 3.060 kcal.",
            "PRONTIDÃO NEURAL · Recuperação 4/5 adequada para progressão.",
        ]),
        ("c-3", 14, 80.9, 3090, 4, 4, [
            "SUPERÁVIT CALIBRADO · Variação de +0.40 kg/sem dentro da zona de hipertrofia limpa.",
            "ADERÊNCIA OPERACIONAL · 4/4 sessões e média de 3.090 kcal.",
            "PRONTIDÃO NEURAL · Recuperação 4/5 adequada para progressão.",
        ]),
        ("c-4", 7, 81.1, 3050, 3, 3, [
            "SUPERÁVIT CALIBRADO · Variação de +0.20 kg/sem dentro da zona de hipertrofia limpa.",
            "ADERÊNCIA OPERACIONAL · 3/4 sessões e média de 3.050 kcal.",
            "PRONTIDÃO NEURAL · Recuperação 3/5 adequada para progressão.",
        ]),
        ("c-5", 1, 81.4, 3080, 4, 3, [
            "SUPERÁVIT CALIBRADO · Variação de +0.30 kg/sem dentro da zona de hipertrofia limpa.",
            "ADERÊNCIA OPERACIONAL · 4/4 sessões e média de 3.080 kcal.",
            "ALERTA DE RECUPERAÇÃO · Índice 3/5 com desaceleração ativa de e1RM no Agachamento Livre.",
        ]),
    ]
    for cid, days_ago, weight, kcal, sess_count, rec, lines in seed_checkins:
        db.add(
            WeeklyCheckinModel(
                id=cid,
                athlete_id=DEFAULT_ATHLETE_ID,
                date=_iso_days_ago(days_ago),
                weight_kg=weight,
                avg_daily_calories=kcal,
                sessions_completed=sess_count,
                recovery_score=rec,
                verdict_lines_json=lines,
                suggested_calorie_delta=0,
            )
        )

    db.add(
        DomainEventModel(
            id=f"ev-{uuid4().hex[:10]}",
            athlete_id=DEFAULT_ATHLETE_ID,
            event_type="DEMO_SEEDED",
            algo_version=ALGO_VERSION,
            payload_json={"sessions": len(seed_sessions), "goals": 2, "checkins": len(seed_checkins)},
            created_at=now_iso,
        )
    )
    db.commit()
    db.refresh(athlete)
    return athlete


def serialize_system_state(db: Session, athlete_id: str = DEFAULT_ATHLETE_ID) -> SystemStateResponse:
    """Load complete athlete state from relational tables and convert to camelCase schema."""
    stmt = (
        select(AthleteModel)
        .where(AthleteModel.id == athlete_id)
        .options(
            selectinload(AthleteModel.sessions).selectinload(WorkoutSessionModel.sets),
            selectinload(AthleteModel.goals),
            selectinload(AthleteModel.checkins),
        )
    )
    athlete = db.scalar(stmt)
    if athlete is None:
        athlete = ensure_default_athlete(db)
        athlete = db.scalar(stmt)
    assert athlete is not None

    return SystemStateResponse(
        profile=AthleteProfileSchema(
            name=athlete.name,
            age=athlete.age,
            heightCm=athlete.height_cm,
            weightKg=athlete.weight_kg,
            sex=athlete.sex,  # type: ignore[arg-type]
            activityFactor=athlete.activity_factor,
            goal=athlete.goal,  # type: ignore[arg-type]
            targetSessionsPerWeek=athlete.target_sessions_per_week,
            soundEnabled=athlete.sound_enabled,
        ),
        workouts=[
            WorkoutSessionSchema(
                id=s.id,
                date=s.date,
                label=s.label,
                sets=[
                    WorkoutSetSchema(
                        id=st.id,
                        exerciseId=st.exercise_id,
                        weightKg=st.weight_kg,
                        reps=st.reps,
                        e1rm=st.e1rm,
                        volume=st.volume,
                        createdAt=st.created_at,
                    )
                    for st in s.sets
                ],
            )
            for s in athlete.sessions
        ],
        goals=[
            StrengthGoalSchema(
                id=g.id,
                exerciseId=g.exercise_id,
                baselineE1RM=g.baseline_e1rm,
                targetE1RM=g.target_e1rm,
                weeks=g.weeks,
                createdAt=g.created_at,
                feasibility=g.feasibility,  # type: ignore[arg-type]
                weeklyPctRequired=g.weekly_pct_required,
                checkpoints=[GoalCheckpointSchema(**cp) for cp in g.checkpoints_json],
            )
            for g in athlete.goals
        ],
        checkins=[
            WeeklyCheckinSchema(
                id=c.id,
                date=c.date,
                weightKg=c.weight_kg,
                avgDailyCalories=c.avg_daily_calories,
                sessionsCompleted=c.sessions_completed,
                recoveryScore=c.recovery_score,
                verdictLines=list(c.verdict_lines_json),
                suggestedCalorieDelta=c.suggested_calorie_delta,
            )
            for c in athlete.checkins
        ],
        bonusXp=athlete.bonus_xp,
    )


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    db_url = get_settings().effective_database_url
    db_kind = "postgres" if db_url.startswith("postgresql") else "sqlite"
    redis_status = "connected" if cache_client.is_redis_live() else "fallback"
    return HealthResponse(
        status="ok",
        database=db_kind,
        redis=redis_status,
        algoVersion=ALGO_VERSION,
    )


@router.get("/state", response_model=SystemStateResponse)
def get_system_state(db: Session = Depends(get_db)) -> SystemStateResponse:
    cached = cache_client.get_json(STATE_CACHE_KEY)
    if cached is not None:
        return SystemStateResponse.model_validate(cached)

    ensure_default_athlete(db)
    state = serialize_system_state(db)
    cache_client.set_json(STATE_CACHE_KEY, state.model_dump(), ttl_seconds=60)
    return state


@router.patch("/athlete/profile", response_model=AthleteProfileSchema)
def update_athlete_profile(
    payload: UpdateProfileRequest,
    db: Session = Depends(get_db),
) -> AthleteProfileSchema:
    athlete = ensure_default_athlete(db)
    updates = payload.model_dump(exclude_none=True)

    field_map = {
        "name": "name",
        "age": "age",
        "heightCm": "height_cm",
        "weightKg": "weight_kg",
        "sex": "sex",
        "activityFactor": "activity_factor",
        "goal": "goal",
        "targetSessionsPerWeek": "target_sessions_per_week",
        "soundEnabled": "sound_enabled",
    }
    for api_key, col_name in field_map.items():
        if api_key in updates:
            setattr(athlete, col_name, updates[api_key])

    athlete.updated_at = _utc_now()
    db.add(
        DomainEventModel(
            id=f"ev-{uuid4().hex[:10]}",
            athlete_id=athlete.id,
            event_type="PROFILE_UPDATED",
            algo_version=ALGO_VERSION,
            payload_json=updates,
            created_at=athlete.updated_at,
        )
    )
    db.commit()
    db.refresh(athlete)
    cache_client.invalidate(STATE_CACHE_KEY)

    return AthleteProfileSchema(
        name=athlete.name,
        age=athlete.age,
        heightCm=athlete.height_cm,
        weightKg=athlete.weight_kg,
        sex=athlete.sex,  # type: ignore[arg-type]
        activityFactor=athlete.activity_factor,
        goal=athlete.goal,  # type: ignore[arg-type]
        targetSessionsPerWeek=athlete.target_sessions_per_week,
        soundEnabled=athlete.sound_enabled,
    )


@router.post("/system/reset-demo", response_model=SystemStateResponse)
def reset_demo_state(db: Session = Depends(get_db)) -> SystemStateResponse:
    ensure_default_athlete(db, reset=True)
    cache_client.invalidate(STATE_CACHE_KEY)
    state = serialize_system_state(db)
    cache_client.set_json(STATE_CACHE_KEY, state.model_dump(), ttl_seconds=60)
    return state
