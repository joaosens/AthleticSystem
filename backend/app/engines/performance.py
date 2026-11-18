"""Deterministic strength performance calculations (e1RM, volume, relative strength)."""


def calculate_e1rm(weight_kg: float, reps: int) -> float:
    """Estimate 1RM using Epley formula capped at 20 repetitions."""
    if weight_kg <= 0 or reps <= 0:
        return 0.0
    if reps == 1:
        return round(weight_kg, 1)
    effective_reps = min(reps, 20)
    return round(weight_kg * (1.0 + effective_reps / 30.0), 1)


def calculate_volume(weight_kg: float, reps: int) -> int:
    """Compute mechanical tonnage volume for a single set."""
    if weight_kg <= 0 or reps <= 0:
        return 0
    return round(weight_kg * reps)


def calculate_relative_strength(e1rm: float, bodyweight_kg: float) -> float:
    """Compute ratio of estimated 1RM to athlete bodyweight."""
    if bodyweight_kg <= 0 or e1rm <= 0:
        return 0.0
    return round(e1rm / bodyweight_kg, 2)
