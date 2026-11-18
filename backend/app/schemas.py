"""Pydantic v2 request/response schemas aligned 1:1 with the frontend contract."""

from typing import Literal

from pydantic import BaseModel, Field

BiologicalSexLiteral = Literal["male", "female"]
ActivityFactorLiteral = Literal[1.35, 1.55, 1.725, 1.9]
NutritionGoalLiteral = Literal["cutting", "maintenance", "bulking"]
RankTierLiteral = Literal["bronze", "silver", "gold", "platinum", "diamond", "legendary"]
RankDivisionLiteral = Literal["III", "II", "I"]
FeasibilityLiteral = Literal["Alta", "Moderada", "Agressiva", "Inviável"]


class AthleteProfileSchema(BaseModel):
    name: str
    age: int
    heightCm: float
    weightKg: float
    sex: BiologicalSexLiteral
    activityFactor: float
    goal: NutritionGoalLiteral
    targetSessionsPerWeek: int
    soundEnabled: bool


class WorkoutSetSchema(BaseModel):
    id: str
    exerciseId: str
    weightKg: float
    reps: int
    e1rm: float
    volume: int
    createdAt: str


class WorkoutSessionSchema(BaseModel):
    id: str
    date: str
    label: str
    sets: list[WorkoutSetSchema]


class GoalCheckpointSchema(BaseModel):
    week: int
    targetE1RM: float
    sharePct: int


class StrengthGoalSchema(BaseModel):
    id: str
    exerciseId: str
    baselineE1RM: float
    targetE1RM: float
    weeks: int
    createdAt: str
    feasibility: FeasibilityLiteral
    weeklyPctRequired: float
    checkpoints: list[GoalCheckpointSchema]


class WeeklyCheckinSchema(BaseModel):
    id: str
    date: str
    weightKg: float
    avgDailyCalories: int
    sessionsCompleted: int
    recoveryScore: int
    verdictLines: list[str]
    suggestedCalorieDelta: int


class SystemStateResponse(BaseModel):
    profile: AthleteProfileSchema
    workouts: list[WorkoutSessionSchema]
    goals: list[StrengthGoalSchema]
    checkins: list[WeeklyCheckinSchema]
    bonusXp: int


class ExerciseDefinitionSchema(BaseModel):
    id: str
    name: str
    muscleGroup: str
    secondaryMuscles: list[str]
    category: str
    limbZone: str
    standardFactor: float
    equipment: str


class RankClassificationSchema(BaseModel):
    tier: RankTierLiteral
    tierName: str
    division: RankDivisionLiteral
    label: str
    color: str
    progressPct: int
    normalizedScore: int
    relativeStrength: float
    e1rm: float
    nextMilestoneLabel: str
    e1rmToNextTier: float


class LogSetRequest(BaseModel):
    exerciseId: str
    weightKg: float = Field(gt=0, le=1000)
    reps: int = Field(ge=1, le=50)


class LogSetResponse(BaseModel):
    set: WorkoutSetSchema
    xpGained: int
    isPR: bool
    previousBestE1RM: float
    rankUp: bool
    oldRank: RankClassificationSchema
    newRank: RankClassificationSchema
    sessionNew: bool
    exercise: ExerciseDefinitionSchema


class CreateGoalRequest(BaseModel):
    exerciseId: str
    targetE1RM: float = Field(gt=0, le=1500)
    weeks: int = Field(ge=1, le=104)


class SubmitCheckinRequest(BaseModel):
    weightKg: float = Field(ge=25, le=350)
    avgDailyCalories: int = Field(ge=600, le=10000)
    sessionsCompleted: int = Field(ge=0, le=21)
    recoveryScore: Literal[1, 2, 3, 4, 5]


class UpdateProfileRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    age: int | None = Field(default=None, ge=14, le=100)
    heightCm: float | None = Field(default=None, ge=100, le=250)
    weightKg: float | None = Field(default=None, ge=25, le=350)
    sex: BiologicalSexLiteral | None = None
    activityFactor: float | None = None
    goal: NutritionGoalLiteral | None = None
    targetSessionsPerWeek: int | None = Field(default=None, ge=1, le=14)
    soundEnabled: bool | None = None


class HealthResponse(BaseModel):
    status: Literal["ok"]
    database: Literal["postgres", "sqlite"]
    redis: Literal["connected", "fallback"]
    algoVersion: str
