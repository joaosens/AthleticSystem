"""Unit tests for pure deterministic physiological and progression engines."""

from datetime import date, timedelta

from app.engines.nutrition import calculate_nutrition_plan
from app.engines.performance import (
    calculate_e1rm,
    calculate_relative_strength,
    calculate_volume,
)
from app.engines.progression import (
    detect_system_alerts,
    evaluate_checkin_verdict,
    evaluate_goal_feasibility,
    generate_goal_checkpoints,
)
from app.engines.ranking import (
    EXERCISE_CATALOG,
    SetRecordView,
    calculate_xp_and_level,
    classify_exercise_rank,
)


def test_nutrition_mifflin_st_jeor_male_and_female() -> None:
    male = calculate_nutrition_plan(
        weight_kg=80.0,
        height_cm=180.0,
        age=25,
        sex="male",
        activity_factor=1.55,
        goal="bulking",
    )
    # BMR = 10*80 + 6.25*180 - 5*25 + 5 = 800 + 1125 - 125 + 5 = 1805
    assert male.bmr == 1805
    assert male.tdee == round(1805 * 1.55)
    assert male.target_calories == male.tdee + 300
    assert male.protein_grams == 160
    assert male.fat_grams == 68

    female = calculate_nutrition_plan(
        weight_kg=60.0,
        height_cm=165.0,
        age=28,
        sex="female",
        activity_factor=1.35,
        goal="maintenance",
    )
    # BMR = 600 + 1031.25 - 140 - 161 = 1330.25 -> 1330
    assert female.bmr == 1330
    assert female.target_calories == female.tdee


def test_nutrition_cutting_safety_floor() -> None:
    light = calculate_nutrition_plan(
        weight_kg=45.0,
        height_cm=155.0,
        age=35,
        sex="female",
        activity_factor=1.35,
        goal="cutting",
    )
    assert light.target_calories >= round(light.bmr * 1.05)


def test_performance_e1rm_and_volume() -> None:
    assert calculate_e1rm(100.0, 1) == 100.0
    assert calculate_e1rm(90.0, 6) == 108.0
    # Reps capped at 20
    assert calculate_e1rm(60.0, 25) == calculate_e1rm(60.0, 20)
    assert calculate_e1rm(0.0, 10) == 0.0
    assert calculate_volume(90.0, 6) == 540
    assert calculate_relative_strength(108.0, 80.0) == 1.35


def test_catalog_count_and_ranking_tiers() -> None:
    assert len(EXERCISE_CATALOG) == 55

    # Supino Reto male 80kg: Gold=1.10*80=88kg, Platinum=1.28*1.1*80=112.64kg, Legendary=1.85*1.1*80=162.8kg
    gold = classify_exercise_rank(92.0, 80.0, "male", "bench-press-barbell")
    assert gold.tier == "gold"
    assert gold.division in ("III", "II", "I")

    legendary = classify_exercise_rank(165.0, 80.0, "male", "bench-press-barbell")
    assert legendary.tier == "legendary"
    assert legendary.label == "Lendário I"
    assert legendary.progress_pct == 100

    # Female adjustment: upper limb (0.68) vs lower limb (0.78)
    female_bench = classify_exercise_rank(60.0, 60.0, "female", "bench-press-barbell")
    assert female_bench.tier in ("platinum", "diamond")


def test_xp_and_level_progression() -> None:
    sets = [
        SetRecordView("bench-press-barbell", 100.0, "2026-10-01"),
        SetRecordView("bench-press-barbell", 105.0, "2026-10-08"),  # +1 PR
    ]
    xp = calculate_xp_and_level(sets, {"2026-10-01", "2026-10-08"}, checkin_count=1, bonus_xp=0)
    # 2 sessions (50) + 2 sets (10) + 1 PR (50) + 1 checkin (60) = 170 XP -> Level 2
    assert xp["total_xp"] == 170
    assert xp["level"] == 2


def test_goal_feasibility_checkpoints_and_deceleration() -> None:
    pct, rating = evaluate_goal_feasibility(100.0, 108.0, 10, "gold")
    assert pct == 0.8
    assert rating == "Moderada"

    _, inviable = evaluate_goal_feasibility(140.0, 200.0, 4, "diamond")
    assert inviable == "Inviável"

    cps = generate_goal_checkpoints(100.0, 120.0, 10)
    assert len(cps) == 3
    assert cps[0]["targetE1RM"] == 108.0
    assert cps[1]["targetE1RM"] == 114.6
    assert cps[2]["targetE1RM"] == 120.0

    ref = date(2026, 11, 18)
    sets = [
        SetRecordView("barbell-squat", 136.0, (ref - timedelta(days=24)).isoformat()),
        SetRecordView("barbell-squat", 140.0, (ref - timedelta(days=16)).isoformat()),
        SetRecordView("barbell-squat", 138.0, (ref - timedelta(days=3)).isoformat()),
    ]
    nut = calculate_nutrition_plan(80.0, 178.0, 26, "male", 1.55, "bulking")
    alerts = detect_system_alerts(sets, 80.0, "male", 4, nut, reference_date=ref)
    assert any(a["tag"] == "DESACELERAÇÃO DETECTADA" and a.get("exerciseId") == "barbell-squat" for a in alerts)


def test_weekly_checkin_verdict_calorie_adjustment() -> None:
    nut = calculate_nutrition_plan(80.0, 178.0, 26, "male", 1.55, "bulking")
    lines, delta = evaluate_checkin_verdict(
        previous_weight_kg=80.0,
        new_weight_kg=80.0,
        avg_daily_calories=2900,
        sessions_completed=4,
        recovery_score=4,
        goal="bulking",
        target_sessions_per_week=4,
        nutrition=nut,
        has_plateau=False,
    )
    assert len(lines) == 3
    assert delta == 150
