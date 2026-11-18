"""Deterministic Rank classification (Bronze -> Lendario), XP/Level, and Attribute Radar."""

from dataclasses import dataclass
from datetime import date, timedelta
import math
from typing import Literal, Sequence

from app.engines.nutrition import BiologicalSex, NutritionPlanResult
from app.engines.performance import calculate_relative_strength

RankTier = Literal["bronze", "silver", "gold", "platinum", "diamond", "legendary"]
RankDivision = Literal["III", "II", "I"]
ExerciseCategory = Literal["push", "pull", "legs", "core"]
LimbZone = Literal["upper", "lower"]


@dataclass(frozen=True)
class ExerciseDefinition:
    """Metadata and relative-strength standard factor for a curated exercise."""

    id: str
    name: str
    muscle_group: str
    secondary_muscles: tuple[str, ...]
    category: ExerciseCategory
    limb_zone: LimbZone
    standard_factor: float
    equipment: str


@dataclass(frozen=True)
class RankClassification:
    """Deterministic tier/division rank evaluation for an exercise or athlete."""

    tier: RankTier
    tier_name: str
    division: RankDivision
    label: str
    color: str
    progress_pct: int
    normalized_score: int
    relative_strength: float
    e1rm: float
    next_milestone_label: str
    e1rm_to_next_tier: float


@dataclass(frozen=True)
class SetRecordView:
    """Lightweight immutable view of a set used by pure engine functions."""

    exercise_id: str
    e1rm: float
    session_date: str


@dataclass(frozen=True)
class CheckinRecordView:
    """Lightweight immutable view of a weekly check-in for pure engine functions."""

    date: str
    avg_daily_calories: int


RANK_ORDER: tuple[RankTier, ...] = (
    "bronze",
    "silver",
    "gold",
    "platinum",
    "diamond",
    "legendary",
)

RANK_META: dict[RankTier, dict[str, object]] = {
    "bronze": {"name": "Bronze", "base_multiplier": 0.45, "color": "#CD7F32", "order": 0},
    "silver": {"name": "Prata", "base_multiplier": 0.72, "color": "#CBD5E1", "order": 1},
    "gold": {"name": "Ouro", "base_multiplier": 1.00, "color": "#FBBF24", "order": 2},
    "platinum": {"name": "Platina", "base_multiplier": 1.28, "color": "#2DD4BF", "order": 3},
    "diamond": {"name": "Diamante", "base_multiplier": 1.55, "color": "#60A5FA", "order": 4},
    "legendary": {"name": "Lendário", "base_multiplier": 1.85, "color": "#E11D48", "order": 5},
}

# Exact 1:1 parity with frontend/src/api.ts (55 curated exercises across 9 muscle groups)
EXERCISE_CATALOG: tuple[ExerciseDefinition, ...] = (
    # Peitoral (6)
    ExerciseDefinition("bench-press-barbell", "Supino Reto com Barra", "Peitoral", ("Ombros", "Tríceps"), "push", "upper", 1.10, "Barra"),
    ExerciseDefinition("incline-bench-barbell", "Supino Inclinado com Barra", "Peitoral", ("Ombros", "Tríceps"), "push", "upper", 0.92, "Barra"),
    ExerciseDefinition("incline-dumbbell-press", "Supino Inclinado com Halteres (Par)", "Peitoral", ("Ombros", "Tríceps"), "push", "upper", 0.85, "Halteres"),
    ExerciseDefinition("flat-dumbbell-press", "Supino Reto com Halteres (Par)", "Peitoral", ("Ombros", "Tríceps"), "push", "upper", 0.96, "Halteres"),
    ExerciseDefinition("weighted-dip", "Paralelas / Mergulho (Peso Total)", "Peitoral", ("Tríceps", "Ombros"), "push", "upper", 1.38, "Peso Corporal"),
    ExerciseDefinition("cable-crossover", "Crucifixo Polia Média", "Peitoral", ("Ombros",), "push", "upper", 0.55, "Cabo"),
    # Costas (7)
    ExerciseDefinition("barbell-row", "Remada Curvada com Barra", "Costas", ("Bíceps", "Ombros"), "pull", "upper", 1.00, "Barra"),
    ExerciseDefinition("weighted-pullup", "Barra Fixa Pronada (Peso Total)", "Costas", ("Bíceps",), "pull", "upper", 1.35, "Peso Corporal"),
    ExerciseDefinition("lat-pulldown", "Puxada Alta Aberta na Polia", "Costas", ("Bíceps",), "pull", "upper", 0.98, "Cabo"),
    ExerciseDefinition("seated-cable-row", "Remada Baixa Triângulo", "Costas", ("Bíceps",), "pull", "upper", 0.95, "Cabo"),
    ExerciseDefinition("one-arm-dumbbell-row", "Remada Unilateral Serrote", "Costas", ("Bíceps",), "pull", "upper", 0.56, "Halteres"),
    ExerciseDefinition("t-bar-row", "Remada Cavalinho Apoiada", "Costas", ("Bíceps", "Ombros"), "pull", "upper", 1.05, "Máquina"),
    ExerciseDefinition("straight-arm-pulldown", "Pulldown Braços Estendidos", "Costas", ("Core",), "pull", "upper", 0.48, "Cabo"),
    # Ombros (6)
    ExerciseDefinition("overhead-press", "Desenvolvimento Militar com Barra", "Ombros", ("Tríceps", "Core"), "push", "upper", 0.75, "Barra"),
    ExerciseDefinition("dumbbell-shoulder-press", "Desenvolvimento Sentado Halteres (Par)", "Ombros", ("Tríceps",), "push", "upper", 0.68, "Halteres"),
    ExerciseDefinition("lateral-raise-dumbbell", "Elevação Lateral com Halteres (Par)", "Ombros", (), "push", "upper", 0.34, "Halteres"),
    ExerciseDefinition("lateral-raise-cable", "Elevação Lateral na Polia Unilateral", "Ombros", (), "push", "upper", 0.19, "Cabo"),
    ExerciseDefinition("face-pull", "Face Pull na Polia com Corda", "Ombros", ("Costas",), "pull", "upper", 0.44, "Cabo"),
    ExerciseDefinition("reverse-pec-deck", "Crucifixo Invertido Máquina", "Ombros", ("Costas",), "pull", "upper", 0.65, "Máquina"),
    # Quadríceps (7)
    ExerciseDefinition("barbell-squat", "Agachamento Livre com Barra", "Quadríceps", ("Posterior / Glúteos", "Core"), "legs", "lower", 1.50, "Barra"),
    ExerciseDefinition("front-squat", "Agachamento Frontal com Barra", "Quadríceps", ("Core", "Posterior / Glúteos"), "legs", "lower", 1.22, "Barra"),
    ExerciseDefinition("leg-press-45", "Leg Press 45°", "Quadríceps", ("Posterior / Glúteos",), "legs", "lower", 2.60, "Máquina"),
    ExerciseDefinition("hack-squat", "Agachamento Hack Máquina", "Quadríceps", ("Posterior / Glúteos",), "legs", "lower", 1.75, "Máquina"),
    ExerciseDefinition("leg-extension", "Cadeira Extensora", "Quadríceps", (), "legs", "lower", 1.05, "Máquina"),
    ExerciseDefinition("bulgarian-split-squat", "Agachamento Búlgaro (Carga Adicional)", "Quadríceps", ("Posterior / Glúteos",), "legs", "lower", 0.62, "Halteres"),
    ExerciseDefinition("smith-squat", "Agachamento no Smith", "Quadríceps", ("Posterior / Glúteos",), "legs", "lower", 1.40, "Máquina"),
    # Posterior / Glúteos (7)
    ExerciseDefinition("deadlift", "Levantamento Terra Convencional", "Posterior / Glúteos", ("Costas", "Quadríceps", "Core"), "legs", "lower", 1.80, "Barra"),
    ExerciseDefinition("romanian-deadlift", "Stiff / Terra Romeno com Barra", "Posterior / Glúteos", ("Costas",), "legs", "lower", 1.38, "Barra"),
    ExerciseDefinition("sumo-deadlift", "Levantamento Terra Sumô", "Posterior / Glúteos", ("Quadríceps", "Costas"), "legs", "lower", 1.82, "Barra"),
    ExerciseDefinition("hip-thrust", "Elevação Pélvica com Barra", "Posterior / Glúteos", (), "legs", "lower", 1.85, "Barra"),
    ExerciseDefinition("lying-leg-curl", "Mesa Flexora", "Posterior / Glúteos", (), "legs", "lower", 0.72, "Máquina"),
    ExerciseDefinition("seated-leg-curl", "Cadeira Flexora", "Posterior / Glúteos", (), "legs", "lower", 0.85, "Máquina"),
    ExerciseDefinition("back-extension", "Extensão Lombar 45° (Carga)", "Posterior / Glúteos", ("Costas",), "legs", "lower", 0.45, "Peso Corporal"),
    # Bíceps (6)
    ExerciseDefinition("barbell-curl", "Rosca Direta com Barra Reta", "Bíceps", (), "pull", "upper", 0.56, "Barra"),
    ExerciseDefinition("ez-bar-curl", "Rosca Direta Barra W", "Bíceps", (), "pull", "upper", 0.58, "Barra"),
    ExerciseDefinition("incline-dumbbell-curl", "Rosca Inclinada Halteres (Par)", "Bíceps", (), "pull", "upper", 0.44, "Halteres"),
    ExerciseDefinition("hammer-curl", "Rosca Martelo com Halteres (Par)", "Bíceps", (), "pull", "upper", 0.50, "Halteres"),
    ExerciseDefinition("preacher-curl", "Rosca Scott Máquina / Barra W", "Bíceps", (), "pull", "upper", 0.54, "Máquina"),
    ExerciseDefinition("cable-curl", "Rosca Direta na Polia Baixa", "Bíceps", (), "pull", "upper", 0.52, "Cabo"),
    # Tríceps (6)
    ExerciseDefinition("close-grip-bench", "Supino Fechado com Barra", "Tríceps", ("Peitoral", "Ombros"), "push", "upper", 0.96, "Barra"),
    ExerciseDefinition("skull-crusher", "Tríceps Testa com Barra W", "Tríceps", (), "push", "upper", 0.54, "Barra"),
    ExerciseDefinition("triceps-pushdown-bar", "Tríceps Polia Barra Reta", "Tríceps", (), "push", "upper", 0.65, "Cabo"),
    ExerciseDefinition("triceps-rope-pushdown", "Tríceps Corda na Polia", "Tríceps", (), "push", "upper", 0.52, "Cabo"),
    ExerciseDefinition("overhead-cable-extension", "Tríceps Francês na Polia", "Tríceps", (), "push", "upper", 0.50, "Cabo"),
    ExerciseDefinition("machine-dip", "Mergulho Articulado Máquina", "Tríceps", ("Peitoral",), "push", "upper", 1.15, "Máquina"),
    # Core (5)
    ExerciseDefinition("cable-crunch", "Abdominal Supra na Polia", "Core", (), "core", "lower", 0.70, "Cabo"),
    ExerciseDefinition("hanging-leg-raise", "Elevação de Pernas na Barra (Carga)", "Core", (), "core", "lower", 0.28, "Peso Corporal"),
    ExerciseDefinition("ab-wheel-rollout", "Roda Abdominal (Carga / Reps)", "Core", ("Ombros",), "core", "lower", 0.30, "Peso Corporal"),
    ExerciseDefinition("pallof-press", "Pallof Press Anti-Rotação", "Core", (), "core", "lower", 0.32, "Cabo"),
    ExerciseDefinition("weighted-plank", "Prancha Isométrica com Anilha", "Core", (), "core", "lower", 0.36, "Peso Corporal"),
    # Panturrilhas (5)
    ExerciseDefinition("standing-calf-raise", "Panturrilha em Pé Máquina", "Panturrilhas", (), "legs", "lower", 1.45, "Máquina"),
    ExerciseDefinition("seated-calf-raise", "Panturrilha Sentado Sóleo", "Panturrilhas", (), "legs", "lower", 0.85, "Máquina"),
    ExerciseDefinition("leg-press-calf-raise", "Panturrilha no Leg Press 45°", "Panturrilhas", (), "legs", "lower", 1.90, "Máquina"),
    ExerciseDefinition("smith-calf-raise", "Panturrilha no Smith com Step", "Panturrilhas", (), "legs", "lower", 1.35, "Máquina"),
    ExerciseDefinition("single-leg-calf-raise", "Panturrilha Unilateral com Halter", "Panturrilhas", (), "legs", "lower", 0.35, "Halteres"),
)

EXERCISE_MAP: dict[str, ExerciseDefinition] = {ex.id: ex for ex in EXERCISE_CATALOG}


def get_tier_threshold_rs(
    tier: RankTier,
    exercise: ExerciseDefinition,
    sex: BiologicalSex,
) -> float:
    """Compute relative strength threshold for a rank tier adjusted by exercise and sex."""
    sex_zone_factor = 1.0 if sex == "male" else (0.68 if exercise.limb_zone == "upper" else 0.78)
    base_mult = float(RANK_META[tier]["base_multiplier"])  # type: ignore[arg-type]
    return base_mult * exercise.standard_factor * sex_zone_factor


def classify_exercise_rank(
    e1rm: float,
    bodyweight_kg: float,
    sex: BiologicalSex,
    exercise_id: str,
) -> RankClassification:
    """Classify an exercise e1RM into Bronze..Lendario with III/II/I divisions."""
    exercise = EXERCISE_MAP[exercise_id]
    rs = calculate_relative_strength(e1rm, bodyweight_kg)
    thresholds = [(t, get_tier_threshold_rs(t, exercise, sex)) for t in RANK_ORDER]
    bronze_rs = thresholds[0][1]
    legendary_rs = thresholds[-1][1]

    if rs >= legendary_rs:
        return RankClassification(
            tier="legendary",
            tier_name=str(RANK_META["legendary"]["name"]),
            division="I",
            label="Lendário I",
            color=str(RANK_META["legendary"]["color"]),
            progress_pct=100,
            normalized_score=100,
            relative_strength=rs,
            e1rm=e1rm,
            next_milestone_label="Patamar Máximo Atingido",
            e1rm_to_next_tier=0.0,
        )

    tier_idx = 0
    for idx in range(len(thresholds) - 1):
        if rs >= thresholds[idx][1]:
            tier_idx = idx

    curr_tier, curr_rs = thresholds[tier_idx]
    next_tier, next_rs = thresholds[tier_idx + 1]
    span = max(0.01, next_rs - curr_rs)
    raw_pct = ((rs - curr_rs) / span) * 100.0
    progress_pct = max(0, min(99, round(raw_pct)))

    division: RankDivision = "III"
    if progress_pct >= 67:
        division = "I"
    elif progress_pct >= 34:
        division = "II"

    tier_name = str(RANK_META[curr_tier]["name"])
    next_name = str(RANK_META[next_tier]["name"])
    color = str(RANK_META[curr_tier]["color"])

    normalized_score = max(
        4,
        min(99, round(((rs - bronze_rs * 0.5) / (legendary_rs - bronze_rs * 0.5)) * 100.0)),
    )
    next_target_e1rm = round(next_rs * bodyweight_kg, 1)
    e1rm_to_next = max(0.0, round(next_target_e1rm - e1rm, 1))

    return RankClassification(
        tier=curr_tier,
        tier_name=tier_name,
        division=division,
        label=f"{tier_name} {division}",
        color=color,
        progress_pct=progress_pct,
        normalized_score=normalized_score,
        relative_strength=rs,
        e1rm=e1rm,
        next_milestone_label=f"{next_name} III ({next_target_e1rm} kg)",
        e1rm_to_next_tier=e1rm_to_next,
    )


def calculate_overall_athlete_rank(
    sets: Sequence[SetRecordView],
    bodyweight_kg: float,
    sex: BiologicalSex,
) -> RankClassification:
    """Compute overall athlete rank from top representative exercises."""
    best_by_ex: dict[str, float] = {}
    for s in sets:
        if best_by_ex.get(s.exercise_id, 0.0) < s.e1rm:
            best_by_ex[s.exercise_id] = s.e1rm

    classifications: list[RankClassification] = []
    for ex_id, best_e1rm in best_by_ex.items():
        if ex_id in EXERCISE_MAP and best_e1rm > 0:
            classifications.append(classify_exercise_rank(best_e1rm, bodyweight_kg, sex, ex_id))

    if not classifications:
        return RankClassification(
            tier="bronze",
            tier_name="Bronze",
            division="III",
            label="Bronze III",
            color=str(RANK_META["bronze"]["color"]),
            progress_pct=0,
            normalized_score=0,
            relative_strength=0.0,
            e1rm=0.0,
            next_milestone_label="Prata III",
            e1rm_to_next_tier=0.0,
        )

    top_scores = sorted(classifications, key=lambda c: c.normalized_score, reverse=True)[:6]
    avg_score = round(sum(c.normalized_score for c in top_scores) / len(top_scores))

    brackets: tuple[tuple[RankTier, int, int], ...] = (
        ("bronze", 0, 22),
        ("silver", 22, 40),
        ("gold", 40, 60),
        ("platinum", 60, 78),
        ("diamond", 78, 93),
        ("legendary", 93, 100),
    )
    active = next((b for b in brackets if avg_score < b[2]), brackets[-1])
    tier, b_min, b_max = active
    span = max(1, b_max - b_min)
    progress_pct = 100 if tier == "legendary" else max(0, min(99, round(((avg_score - b_min) / span) * 100)))

    division: RankDivision = "III"
    if tier == "legendary" or progress_pct >= 67:
        division = "I"
    elif progress_pct >= 34:
        division = "II"

    tier_name = str(RANK_META[tier]["name"])
    next_idx = min(len(RANK_ORDER) - 1, RANK_ORDER.index(tier) + 1)
    next_tier = RANK_ORDER[next_idx]

    return RankClassification(
        tier=tier,
        tier_name=tier_name,
        division=division,
        label=f"{tier_name} {division}",
        color=str(RANK_META[tier]["color"]),
        progress_pct=progress_pct,
        normalized_score=avg_score,
        relative_strength=round(sum(c.relative_strength for c in top_scores) / len(top_scores), 2),
        e1rm=round(sum(c.e1rm for c in top_scores) / len(top_scores)),
        next_milestone_label="Patamar Máximo" if tier == "legendary" else f"{RANK_META[next_tier]['name']} III",
        e1rm_to_next_tier=0.0,
    )


def calculate_xp_and_level(
    sets: Sequence[SetRecordView],
    session_dates_with_sets: set[str],
    checkin_count: int,
    bonus_xp: int,
) -> dict[str, int]:
    """Compute deterministic XP total and athlete level."""
    best_by_ex: dict[str, float] = {}
    pr_count = 0
    for s in sorted(sets, key=lambda item: item.session_date):
        prev = best_by_ex.get(s.exercise_id, 0.0)
        if s.e1rm > prev:
            if prev > 0:
                pr_count += 1
            best_by_ex[s.exercise_id] = s.e1rm

    total_xp = (
        len(session_dates_with_sets) * 25
        + len(sets) * 5
        + pr_count * 50
        + checkin_count * 60
        + bonus_xp
    )
    level = math.floor(math.sqrt(total_xp / 100.0)) + 1
    floor_xp = ((level - 1) ** 2) * 100
    next_xp = (level ** 2) * 100
    span = max(1, next_xp - floor_xp)
    progress_pct = min(100, round(((total_xp - floor_xp) / span) * 100))

    return {
        "total_xp": total_xp,
        "level": level,
        "current_level_floor_xp": floor_xp,
        "next_level_xp": next_xp,
        "level_progress_pct": progress_pct,
    }


def calculate_attribute_radar(
    sets: Sequence[SetRecordView],
    checkins: Sequence[CheckinRecordView],
    bodyweight_kg: float,
    sex: BiologicalSex,
    target_sessions_per_week: int,
    nutrition: NutritionPlanResult,
    reference_date: date | None = None,
) -> list[dict[str, object]]:
    """Compute 5 attribute scores (FOR, VOL, CON, EQU, NUT) in range 0..100."""
    today = reference_date or date.today()
    cutoff_28 = (today - timedelta(days=28)).isoformat()

    overall = calculate_overall_athlete_rank(sets, bodyweight_kg, sex)
    for_score = max(15, overall.normalized_score)

    recent_sets = [s for s in sets if s.session_date >= cutoff_28]
    recent_session_dates = {s.session_date for s in recent_sets}
    avg_weekly_sets = len(recent_sets) / 4.0
    vol_score = min(100, round((avg_weekly_sets / 64.0) * 100.0))

    target_4w = max(1, target_sessions_per_week * 4)
    con_score = min(100, round((len(recent_session_dates) / target_4w) * 100.0))

    cat_sets: dict[ExerciseCategory, int] = {"push": 0, "pull": 0, "legs": 0, "core": 0}
    for s in recent_sets:
        ex = EXERCISE_MAP.get(s.exercise_id)
        if ex:
            cat_sets[ex.category] += 1

    push_pull_ratio = (
        min(cat_sets["push"], cat_sets["pull"]) / max(1, max(cat_sets["push"], cat_sets["pull"]))
        if (cat_sets["push"] + cat_sets["pull"]) > 0
        else 0.5
    )
    legs_share = min(1.0, cat_sets["legs"] / (len(recent_sets) * 0.28)) if recent_sets else 0.4
    core_bonus = 1.0 if cat_sets["core"] >= 4 else cat_sets["core"] / 4.0
    equ_score = min(100, round((push_pull_ratio * 0.45 + legs_share * 0.40 + core_bonus * 0.15) * 100.0))

    latest_checkin = max(checkins, key=lambda c: c.date) if checkins else None
    nut_score = 55
    if latest_checkin:
        kcal_diff = abs(latest_checkin.avg_daily_calories - nutrition.target_calories)
        deviation_pct = kcal_diff / max(1, nutrition.target_calories)
        nut_score = max(25, min(100, round((1.0 - deviation_pct * 2.4) * 100.0)))

    return [
        {"code": "FOR", "label": "Força Máxima", "value": for_score, "fullMark": 100},
        {"code": "VOL", "label": "Capacidade Volume", "value": vol_score, "fullMark": 100},
        {"code": "CON", "label": "Consistência", "value": con_score, "fullMark": 100},
        {"code": "EQU", "label": "Equilíbrio", "value": equ_score, "fullMark": 100},
        {"code": "NUT", "label": "Precisão Metabólica", "value": nut_score, "fullMark": 100},
    ]
