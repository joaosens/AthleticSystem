"""Deterministic Goal feasibility, checkpoints, plateau alerts, and check-in verdicts."""

from datetime import date, timedelta
from typing import Literal, Sequence

from app.engines.nutrition import BiologicalSex, NutritionGoal, NutritionPlanResult
from app.engines.ranking import (
    EXERCISE_MAP,
    RankTier,
    SetRecordView,
    classify_exercise_rank,
)

FeasibilityRating = Literal["Alta", "Moderada", "Agressiva", "Inviável"]


def evaluate_goal_feasibility(
    current_e1rm: float,
    target_e1rm: float,
    weeks: int,
    current_tier: RankTier,
) -> tuple[float, FeasibilityRating]:
    """Compute required weekly gain percentage and deterministic feasibility rating."""
    if current_e1rm <= 0 or target_e1rm <= current_e1rm or weeks <= 0:
        return 0.0, "Alta"

    weekly_pct = round(((target_e1rm - current_e1rm) / current_e1rm / weeks) * 100.0, 2)

    if current_tier in ("gold", "platinum"):
        high_lim, mod_lim, agg_lim = 0.60, 1.00, 1.60
    elif current_tier in ("diamond", "legendary"):
        high_lim, mod_lim, agg_lim = 0.25, 0.45, 0.75
    else:
        high_lim, mod_lim, agg_lim = 1.50, 2.50, 3.50

    if weekly_pct <= high_lim:
        rating: FeasibilityRating = "Alta"
    elif weekly_pct <= mod_lim:
        rating = "Moderada"
    elif weekly_pct <= agg_lim:
        rating = "Agressiva"
    else:
        rating = "Inviável"

    return weekly_pct, rating


def generate_goal_checkpoints(
    current_e1rm: float,
    target_e1rm: float,
    weeks: int,
) -> list[dict[str, float | int]]:
    """Create 3 decelerating progression checkpoints (40%, 73%, 100% of gain)."""
    delta = max(0.0, target_e1rm - current_e1rm)
    w1 = max(1, round(weeks * 0.33))
    w2 = max(w1 + 1, round(weeks * 0.66))
    w3 = max(w2 + 1, weeks)

    return [
        {"week": w1, "targetE1RM": round(current_e1rm + delta * 0.40, 1), "sharePct": 40},
        {"week": w2, "targetE1RM": round(current_e1rm + delta * 0.73, 1), "sharePct": 73},
        {"week": w3, "targetE1RM": round(target_e1rm, 1), "sharePct": 100},
    ]


def detect_system_alerts(
    sets: Sequence[SetRecordView],
    weight_kg: float,
    sex: BiologicalSex,
    target_sessions_per_week: int,
    nutrition: NutritionPlanResult,
    reference_date: date | None = None,
) -> list[dict[str, str]]:
    """Detect deceleration plateaus, latest PRs, and weekly adherence telemetry."""
    today = reference_date or date.today()
    cutoff_14 = (today - timedelta(days=14)).isoformat()
    cutoff_7 = (today - timedelta(days=7)).isoformat()

    alerts: list[dict[str, str]] = []

    # Group best e1RM per session date per exercise
    session_bests_by_ex: dict[str, dict[str, float]] = {}
    for s in sorted(sets, key=lambda item: item.session_date):
        ex_dates = session_bests_by_ex.setdefault(s.exercise_id, {})
        if ex_dates.get(s.session_date, 0.0) < s.e1rm:
            ex_dates[s.session_date] = s.e1rm

    for exercise_id, date_map in session_bests_by_ex.items():
        entries = sorted(date_map.items(), key=lambda pair: pair[0])
        recent = [e1rm for d, e1rm in entries if d >= cutoff_14]
        prior = [e1rm for d, e1rm in entries if d < cutoff_14]
        if len(entries) >= 3 and len(recent) >= 1 and len(prior) >= 2:
            prior_best = max(prior)
            recent_best = max(recent)
            if recent_best < prior_best * 1.005:
                ex = EXERCISE_MAP.get(exercise_id)
                if ex:
                    alerts.append(
                        {
                            "id": f"decel-{exercise_id}",
                            "severity": "warning",
                            "tag": "DESACELERAÇÃO DETECTADA",
                            "exerciseId": exercise_id,
                            "message": (
                                f"{ex.name} estabilizado em {recent_best:.1f} kg de e1RM frente ao teto "
                                f"prévio de {prior_best:.1f} kg. Considere deload de 1 semana ou ajuste calórico no check-in."
                            ),
                        }
                    )

    # Latest PR alert
    all_dates = sorted({s.session_date for s in sets})
    if all_dates:
        latest_date = all_dates[-1]
        for s in [item for item in sets if item.session_date == latest_date]:
            prior_entries = [
                e1rm for d, e1rm in session_bests_by_ex.get(s.exercise_id, {}).items() if d < latest_date
            ]
            if prior_entries:
                prior_best = max(prior_entries)
                if s.e1rm > prior_best:
                    ex = EXERCISE_MAP.get(s.exercise_id)
                    if ex:
                        pct = ((s.e1rm - prior_best) / prior_best) * 100.0
                        rank = classify_exercise_rank(s.e1rm, weight_kg, sex, ex.id)
                        alerts.append(
                            {
                                "id": f"pr-{latest_date}-{ex.id}",
                                "severity": "positive",
                                "tag": "RECORDE RECENTE",
                                "exerciseId": ex.id,
                                "message": (
                                    f"{ex.name} · e1RM elevado para {s.e1rm:.1f} kg (+{pct:.1f}%). "
                                    f"Classificação atual: {rank.label}."
                                ),
                            }
                        )
                        break

    sessions_7d = len({s.session_date for s in sets if s.session_date >= cutoff_7})
    kcal_fmt = f"{nutrition.target_calories:,}".replace(",", ".")
    alerts.append(
        {
            "id": "adherence-status",
            "severity": "system",
            "tag": "TELEMETRIA SEMANAL",
            "message": (
                f"Aderência nos últimos 7 dias: {sessions_7d}/{target_sessions_per_week} sessões concluídas. "
                f"Alvo metabólico ativo: {kcal_fmt} kcal/dia."
            ),
        }
    )
    return alerts


def evaluate_checkin_verdict(
    previous_weight_kg: float | None,
    new_weight_kg: float,
    avg_daily_calories: int,
    sessions_completed: int,
    recovery_score: int,
    goal: NutritionGoal,
    target_sessions_per_week: int,
    nutrition: NutritionPlanResult,
    has_plateau: bool,
) -> tuple[list[str], int]:
    """Produce deterministic 3-line weekly verdict and caloric delta recommendation."""
    weight_delta = round(new_weight_kg - previous_weight_kg, 2) if previous_weight_kg is not None else 0.0
    suggested_delta = 0
    sign = "+" if weight_delta >= 0 else ""

    if goal == "bulking":
        if previous_weight_kg is not None and weight_delta < 0.10:
            suggested_delta = 150
            trend_msg = (
                f"TAXA DE GANHO ABAIXO DO ALVO · {sign}{weight_delta:.2f} kg/sem "
                "(alvo: +0.15 a +0.40 kg). Ajuste sugerido: +150 kcal/dia."
            )
        elif previous_weight_kg is not None and weight_delta > 0.55:
            suggested_delta = -150
            trend_msg = (
                f"GANHO ACELERADO DETECTADO · +{weight_delta:.2f} kg/sem acima da banda limpa. "
                "Ajuste sugerido: -150 kcal/dia."
            )
        else:
            trend_msg = (
                f"SUPERÁVIT CALIBRADO · Variação de {sign}{weight_delta:.2f} kg/sem "
                "dentro da zona de hipertrofia limpa."
            )
    elif goal == "cutting":
        if previous_weight_kg is not None and weight_delta > -0.20:
            suggested_delta = -150
            trend_msg = (
                f"DÉFICIT ESTAGNADO · Variação de {sign}{weight_delta:.2f} kg/sem "
                "(alvo: -0.25 a -0.65 kg). Ajuste sugerido: -150 kcal/dia."
            )
        elif previous_weight_kg is not None and weight_delta < -0.85:
            suggested_delta = 150
            trend_msg = (
                f"QUEDA ACENTUADA DE PESO · {weight_delta:.2f} kg/sem eleva risco de perda de força. "
                "Ajuste sugerido: +150 kcal/dia."
            )
        else:
            trend_msg = (
                f"DÉFICIT EFICIENTE · Redução controlada de {weight_delta:.2f} kg/sem "
                "preservando força relativa."
            )
    else:
        if previous_weight_kg is not None and abs(weight_delta) > 0.25:
            suggested_delta = -100 if weight_delta > 0 else 100
            adj_sign = "+" if suggested_delta > 0 else ""
            trend_msg = (
                f"DESVIO DE MANUTENÇÃO · Variação de {sign}{weight_delta:.2f} kg/sem. "
                f"Ajuste sugerido: {adj_sign}{suggested_delta} kcal/dia."
            )
        else:
            trend_msg = "HOMEOSTASE ESTÁVEL · Peso mantido dentro da margem de ±0.25 kg/sem."

    kcal_diff = avg_daily_calories - nutrition.target_calories
    kcal_fmt = f"{avg_daily_calories:,}".replace(",", ".")
    diff_sign = "+" if kcal_diff >= 0 else ""
    adherence_msg = (
        f"ADERÊNCIA OPERACIONAL · {sessions_completed}/{target_sessions_per_week} sessões e média de "
        f"{kcal_fmt} kcal ({diff_sign}{kcal_diff} kcal vs meta)."
    )

    if recovery_score <= 2 or has_plateau:
        plateau_note = " com desaceleração ativa de e1RM" if has_plateau else ""
        recovery_msg = (
            f"ALERTA DE RECUPERAÇÃO · Índice {recovery_score}/5{plateau_note}. "
            "Priorize sono >= 7.5h e reduza 1 série isolada na próxima sessão."
        )
    else:
        recovery_msg = (
            f"PRONTIDÃO NEURAL · Recuperação {recovery_score}/5 adequada "
            "para progressão linear na próxima semana."
        )

    return [trend_msg, adherence_msg, recovery_msg], suggested_delta
