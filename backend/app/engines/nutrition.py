"""Deterministic nutrition calculations (Mifflin-St Jeor, TDEE, and macros)."""

from dataclasses import dataclass
from typing import Literal

BiologicalSex = Literal["male", "female"]
NutritionGoal = Literal["cutting", "maintenance", "bulking"]


@dataclass(frozen=True)
class NutritionPlanResult:
    """Calculated daily energy expenditure and macronutrient targets."""

    bmr: int
    tdee: int
    target_calories: int
    protein_grams: int
    fat_grams: int
    carb_grams: int


def calculate_nutrition_plan(
    weight_kg: float,
    height_cm: float,
    age: int,
    sex: BiologicalSex,
    activity_factor: float,
    goal: NutritionGoal,
) -> NutritionPlanResult:
    """Compute BMR (Mifflin-St Jeor), TDEE, caloric target, and daily macros."""
    base = 10.0 * weight_kg + 6.25 * height_cm - 5.0 * age
    bmr = round(base + 5.0 if sex == "male" else base - 161.0)
    tdee = round(bmr * activity_factor)

    if goal == "cutting":
        target_calories = max(round(bmr * 1.05), tdee - 450)
    elif goal == "bulking":
        target_calories = tdee + 300
    else:
        target_calories = tdee

    protein_per_kg = 2.2 if goal == "cutting" else 2.0
    protein_grams = round(weight_kg * protein_per_kg)
    fat_grams = round(weight_kg * 0.85)
    remaining_kcal = target_calories - (protein_grams * 4 + fat_grams * 9)
    carb_grams = max(50, round(remaining_kcal / 4))

    return NutritionPlanResult(
        bmr=bmr,
        tdee=tdee,
        target_calories=target_calories,
        protein_grams=protein_grams,
        fat_grams=fat_grams,
        carb_grams=carb_grams,
    )
