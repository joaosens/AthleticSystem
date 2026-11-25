import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// ============================================================================
// TYPES & CONSTANTS
// ============================================================================

export type BiologicalSex = "male" | "female";
export type ActivityFactor = 1.35 | 1.55 | 1.725 | 1.9;
export type NutritionGoal = "cutting" | "maintenance" | "bulking";
export type RankTier =
  | "bronze"
  | "silver"
  | "gold"
  | "platinum"
  | "diamond"
  | "legendary";
export type RankDivision = "III" | "II" | "I";
export type ExerciseCategory = "push" | "pull" | "legs" | "core";
export type LimbZone = "upper" | "lower";
export type MuscleGroup =
  | "Peitoral"
  | "Costas"
  | "Ombros"
  | "Quadríceps"
  | "Posterior / Glúteos"
  | "Bíceps"
  | "Tríceps"
  | "Core"
  | "Panturrilhas";

export type TacticalSound =
  | "set-confirm"
  | "pr-detected"
  | "rank-up"
  | "checkin-complete";

export interface ExerciseDefinition {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  category: ExerciseCategory;
  limbZone: LimbZone;
  standardFactor: number;
  equipment: "Barra" | "Halteres" | "Máquina" | "Cabo" | "Peso Corporal";
}

export interface AthleteProfile {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  sex: BiologicalSex;
  activityFactor: ActivityFactor;
  goal: NutritionGoal;
  targetSessionsPerWeek: number;
  soundEnabled: boolean;
}

export interface WorkoutSetEntry {
  id: string;
  exerciseId: string;
  weightKg: number;
  reps: number;
  e1rm: number;
  volume: number;
  createdAt: string;
}

export interface WorkoutSession {
  id: string;
  date: string; // YYYY-MM-DD
  label: string;
  sets: WorkoutSetEntry[];
}

export interface GoalCheckpoint {
  week: number;
  targetE1RM: number;
  sharePct: number;
}

export interface StrengthGoal {
  id: string;
  exerciseId: string;
  baselineE1RM: number;
  targetE1RM: number;
  weeks: number;
  createdAt: string;
  feasibility: "Alta" | "Moderada" | "Agressiva" | "Inviável";
  weeklyPctRequired: number;
  checkpoints: GoalCheckpoint[];
}

export interface WeeklyCheckin {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  avgDailyCalories: number;
  sessionsCompleted: number;
  recoveryScore: 1 | 2 | 3 | 4 | 5;
  verdictLines: string[];
  suggestedCalorieDelta: number;
}

export interface SystemState {
  profile: AthleteProfile;
  workouts: WorkoutSession[];
  goals: StrengthGoal[];
  checkins: WeeklyCheckin[];
  bonusXp: number;
}

export interface RankClassification {
  tier: RankTier;
  tierName: string;
  division: RankDivision;
  label: string; // e.g. "Ouro II"
  color: string;
  progressPct: number; // 0..100 inside current tier
  normalizedScore: number; // 0..100 overall scale (Bronze 0 -> Legendary 100)
  relativeStrength: number;
  e1rm: number;
  nextMilestoneLabel: string;
  e1rmToNextTier: number;
}

export interface NutritionPlan {
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinGrams: number;
  fatGrams: number;
  carbGrams: number;
}

export interface SystemAlert {
  id: string;
  severity: "system" | "positive" | "warning" | "critical";
  tag: string;
  message: string;
  exerciseId?: string;
}

export interface AttributeRadarPoint {
  code: "FOR" | "VOL" | "CON" | "EQU" | "NUT";
  label: string;
  value: number;
  fullMark: 100;
}

export interface LogSetResult {
  set: WorkoutSetEntry;
  xpGained: number;
  isPR: boolean;
  previousBestE1RM: number;
  rankUp: boolean;
  oldRank: RankClassification;
  newRank: RankClassification;
  sessionNew: boolean;
  exercise: ExerciseDefinition;
}

export interface ShareCardPayload {
  title: string;
  subtitle: string;
  rank: RankClassification;
  metricLabel: string;
  metricValue: string;
  deltaText: string;
  relativeStrengthText: string;
  athleteName: string;
}

export const RANK_META: Record<
  RankTier,
  { name: string; baseMultiplier: number; color: string; order: number }
> = {
  bronze: { name: "Bronze", baseMultiplier: 0.45, color: "#CD7F32", order: 0 },
  silver: { name: "Prata", baseMultiplier: 0.72, color: "#CBD5E1", order: 1 },
  gold: { name: "Ouro", baseMultiplier: 1.0, color: "#FBBF24", order: 2 },
  platinum: { name: "Platina", baseMultiplier: 1.28, color: "#2DD4BF", order: 3 },
  diamond: { name: "Diamante", baseMultiplier: 1.55, color: "#60A5FA", order: 4 },
  legendary: {
    name: "Lendário",
    baseMultiplier: 1.85,
    color: "#E11D48",
    order: 5,
  },
};

export const RANK_ORDER: RankTier[] = [
  "bronze",
  "silver",
  "gold",
  "platinum",
  "diamond",
  "legendary",
];

// ============================================================================
// CURATED EXERCISE CATALOG (55 EXERCISES ACROSS 9 MUSCLE GROUPS)
// ============================================================================

export const EXERCISE_CATALOG: ExerciseDefinition[] = [
  // Peitoral (6)
  {
    id: "bench-press-barbell",
    name: "Supino Reto com Barra",
    muscleGroup: "Peitoral",
    secondaryMuscles: ["Ombros", "Tríceps"],
    category: "push",
    limbZone: "upper",
    standardFactor: 1.1,
    equipment: "Barra",
  },
  {
    id: "incline-bench-barbell",
    name: "Supino Inclinado com Barra",
    muscleGroup: "Peitoral",
    secondaryMuscles: ["Ombros", "Tríceps"],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.92,
    equipment: "Barra",
  },
  {
    id: "incline-dumbbell-press",
    name: "Supino Inclinado com Halteres (Par)",
    muscleGroup: "Peitoral",
    secondaryMuscles: ["Ombros", "Tríceps"],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.85,
    equipment: "Halteres",
  },
  {
    id: "flat-dumbbell-press",
    name: "Supino Reto com Halteres (Par)",
    muscleGroup: "Peitoral",
    secondaryMuscles: ["Ombros", "Tríceps"],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.96,
    equipment: "Halteres",
  },
  {
    id: "weighted-dip",
    name: "Paralelas / Mergulho (Peso Total)",
    muscleGroup: "Peitoral",
    secondaryMuscles: ["Tríceps", "Ombros"],
    category: "push",
    limbZone: "upper",
    standardFactor: 1.38,
    equipment: "Peso Corporal",
  },
  {
    id: "cable-crossover",
    name: "Crucifixo Polia Média",
    muscleGroup: "Peitoral",
    secondaryMuscles: ["Ombros"],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.55,
    equipment: "Cabo",
  },

  // Costas (7)
  {
    id: "barbell-row",
    name: "Remada Curvada com Barra",
    muscleGroup: "Costas",
    secondaryMuscles: ["Bíceps", "Ombros"],
    category: "pull",
    limbZone: "upper",
    standardFactor: 1.0,
    equipment: "Barra",
  },
  {
    id: "weighted-pullup",
    name: "Barra Fixa Pronada (Peso Total)",
    muscleGroup: "Costas",
    secondaryMuscles: ["Bíceps"],
    category: "pull",
    limbZone: "upper",
    standardFactor: 1.35,
    equipment: "Peso Corporal",
  },
  {
    id: "lat-pulldown",
    name: "Puxada Alta Aberta na Polia",
    muscleGroup: "Costas",
    secondaryMuscles: ["Bíceps"],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.98,
    equipment: "Cabo",
  },
  {
    id: "seated-cable-row",
    name: "Remada Baixa Triângulo",
    muscleGroup: "Costas",
    secondaryMuscles: ["Bíceps"],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.95,
    equipment: "Cabo",
  },
  {
    id: "one-arm-dumbbell-row",
    name: "Remada Unilateral Serrote",
    muscleGroup: "Costas",
    secondaryMuscles: ["Bíceps"],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.56,
    equipment: "Halteres",
  },
  {
    id: "t-bar-row",
    name: "Remada Cavalinho Apoiada",
    muscleGroup: "Costas",
    secondaryMuscles: ["Bíceps", "Ombros"],
    category: "pull",
    limbZone: "upper",
    standardFactor: 1.05,
    equipment: "Máquina",
  },
  {
    id: "straight-arm-pulldown",
    name: "Pulldown Braços Estendidos",
    muscleGroup: "Costas",
    secondaryMuscles: ["Core"],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.48,
    equipment: "Cabo",
  },

  // Ombros (6)
  {
    id: "overhead-press",
    name: "Desenvolvimento Militar com Barra",
    muscleGroup: "Ombros",
    secondaryMuscles: ["Tríceps", "Core"],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.75,
    equipment: "Barra",
  },
  {
    id: "dumbbell-shoulder-press",
    name: "Desenvolvimento Sentado Halteres (Par)",
    muscleGroup: "Ombros",
    secondaryMuscles: ["Tríceps"],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.68,
    equipment: "Halteres",
  },
  {
    id: "lateral-raise-dumbbell",
    name: "Elevação Lateral com Halteres (Par)",
    muscleGroup: "Ombros",
    secondaryMuscles: [],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.34,
    equipment: "Halteres",
  },
  {
    id: "lateral-raise-cable",
    name: "Elevação Lateral na Polia Unilateral",
    muscleGroup: "Ombros",
    secondaryMuscles: [],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.19,
    equipment: "Cabo",
  },
  {
    id: "face-pull",
    name: "Face Pull na Polia com Corda",
    muscleGroup: "Ombros",
    secondaryMuscles: ["Costas"],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.44,
    equipment: "Cabo",
  },
  {
    id: "reverse-pec-deck",
    name: "Crucifixo Invertido Máquina",
    muscleGroup: "Ombros",
    secondaryMuscles: ["Costas"],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.65,
    equipment: "Máquina",
  },

  // Quadríceps (7)
  {
    id: "barbell-squat",
    name: "Agachamento Livre com Barra",
    muscleGroup: "Quadríceps",
    secondaryMuscles: ["Posterior / Glúteos", "Core"],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.5,
    equipment: "Barra",
  },
  {
    id: "front-squat",
    name: "Agachamento Frontal com Barra",
    muscleGroup: "Quadríceps",
    secondaryMuscles: ["Core", "Posterior / Glúteos"],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.22,
    equipment: "Barra",
  },
  {
    id: "leg-press-45",
    name: "Leg Press 45°",
    muscleGroup: "Quadríceps",
    secondaryMuscles: ["Posterior / Glúteos"],
    category: "legs",
    limbZone: "lower",
    standardFactor: 2.6,
    equipment: "Máquina",
  },
  {
    id: "hack-squat",
    name: "Agachamento Hack Máquina",
    muscleGroup: "Quadríceps",
    secondaryMuscles: ["Posterior / Glúteos"],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.75,
    equipment: "Máquina",
  },
  {
    id: "leg-extension",
    name: "Cadeira Extensora",
    muscleGroup: "Quadríceps",
    secondaryMuscles: [],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.05,
    equipment: "Máquina",
  },
  {
    id: "bulgarian-split-squat",
    name: "Agachamento Búlgaro (Carga Adicional)",
    muscleGroup: "Quadríceps",
    secondaryMuscles: ["Posterior / Glúteos"],
    category: "legs",
    limbZone: "lower",
    standardFactor: 0.62,
    equipment: "Halteres",
  },
  {
    id: "smith-squat",
    name: "Agachamento no Smith",
    muscleGroup: "Quadríceps",
    secondaryMuscles: ["Posterior / Glúteos"],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.4,
    equipment: "Máquina",
  },

  // Posterior / Glúteos (7)
  {
    id: "deadlift",
    name: "Levantamento Terra Convencional",
    muscleGroup: "Posterior / Glúteos",
    secondaryMuscles: ["Costas", "Quadríceps", "Core"],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.8,
    equipment: "Barra",
  },
  {
    id: "romanian-deadlift",
    name: "Stiff / Terra Romeno com Barra",
    muscleGroup: "Posterior / Glúteos",
    secondaryMuscles: ["Costas"],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.38,
    equipment: "Barra",
  },
  {
    id: "sumo-deadlift",
    name: "Levantamento Terra Sumô",
    muscleGroup: "Posterior / Glúteos",
    secondaryMuscles: ["Quadríceps", "Costas"],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.82,
    equipment: "Barra",
  },
  {
    id: "hip-thrust",
    name: "Elevação Pélvica com Barra",
    muscleGroup: "Posterior / Glúteos",
    secondaryMuscles: [],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.85,
    equipment: "Barra",
  },
  {
    id: "lying-leg-curl",
    name: "Mesa Flexora",
    muscleGroup: "Posterior / Glúteos",
    secondaryMuscles: [],
    category: "legs",
    limbZone: "lower",
    standardFactor: 0.72,
    equipment: "Máquina",
  },
  {
    id: "seated-leg-curl",
    name: "Cadeira Flexora",
    muscleGroup: "Posterior / Glúteos",
    secondaryMuscles: [],
    category: "legs",
    limbZone: "lower",
    standardFactor: 0.85,
    equipment: "Máquina",
  },
  {
    id: "back-extension",
    name: "Extensão Lombar 45° (Carga)",
    muscleGroup: "Posterior / Glúteos",
    secondaryMuscles: ["Costas"],
    category: "legs",
    limbZone: "lower",
    standardFactor: 0.45,
    equipment: "Peso Corporal",
  },

  // Bíceps (6)
  {
    id: "barbell-curl",
    name: "Rosca Direta com Barra Reta",
    muscleGroup: "Bíceps",
    secondaryMuscles: [],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.56,
    equipment: "Barra",
  },
  {
    id: "ez-bar-curl",
    name: "Rosca Direta Barra W",
    muscleGroup: "Bíceps",
    secondaryMuscles: [],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.58,
    equipment: "Barra",
  },
  {
    id: "incline-dumbbell-curl",
    name: "Rosca Inclinada Halteres (Par)",
    muscleGroup: "Bíceps",
    secondaryMuscles: [],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.44,
    equipment: "Halteres",
  },
  {
    id: "hammer-curl",
    name: "Rosca Martelo com Halteres (Par)",
    muscleGroup: "Bíceps",
    secondaryMuscles: [],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.5,
    equipment: "Halteres",
  },
  {
    id: "preacher-curl",
    name: "Rosca Scott Máquina / Barra W",
    muscleGroup: "Bíceps",
    secondaryMuscles: [],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.54,
    equipment: "Máquina",
  },
  {
    id: "cable-curl",
    name: "Rosca Direta na Polia Baixa",
    muscleGroup: "Bíceps",
    secondaryMuscles: [],
    category: "pull",
    limbZone: "upper",
    standardFactor: 0.52,
    equipment: "Cabo",
  },

  // Tríceps (6)
  {
    id: "close-grip-bench",
    name: "Supino Fechado com Barra",
    muscleGroup: "Tríceps",
    secondaryMuscles: ["Peitoral", "Ombros"],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.96,
    equipment: "Barra",
  },
  {
    id: "skull-crusher",
    name: "Tríceps Testa com Barra W",
    muscleGroup: "Tríceps",
    secondaryMuscles: [],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.54,
    equipment: "Barra",
  },
  {
    id: "triceps-pushdown-bar",
    name: "Tríceps Polia Barra Reta",
    muscleGroup: "Tríceps",
    secondaryMuscles: [],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.65,
    equipment: "Cabo",
  },
  {
    id: "triceps-rope-pushdown",
    name: "Tríceps Corda na Polia",
    muscleGroup: "Tríceps",
    secondaryMuscles: [],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.52,
    equipment: "Cabo",
  },
  {
    id: "overhead-cable-extension",
    name: "Tríceps Francês na Polia",
    muscleGroup: "Tríceps",
    secondaryMuscles: [],
    category: "push",
    limbZone: "upper",
    standardFactor: 0.5,
    equipment: "Cabo",
  },
  {
    id: "machine-dip",
    name: "Mergulho Articulado Máquina",
    muscleGroup: "Tríceps",
    secondaryMuscles: ["Peitoral"],
    category: "push",
    limbZone: "upper",
    standardFactor: 1.15,
    equipment: "Máquina",
  },

  // Core (5)
  {
    id: "cable-crunch",
    name: "Abdominal Supra na Polia",
    muscleGroup: "Core",
    secondaryMuscles: [],
    category: "core",
    limbZone: "lower",
    standardFactor: 0.7,
    equipment: "Cabo",
  },
  {
    id: "hanging-leg-raise",
    name: "Elevação de Pernas na Barra (Carga)",
    muscleGroup: "Core",
    secondaryMuscles: [],
    category: "core",
    limbZone: "lower",
    standardFactor: 0.28,
    equipment: "Peso Corporal",
  },
  {
    id: "ab-wheel-rollout",
    name: "Roda Abdominal (Carga / Reps)",
    muscleGroup: "Core",
    secondaryMuscles: ["Ombros"],
    category: "core",
    limbZone: "lower",
    standardFactor: 0.3,
    equipment: "Peso Corporal",
  },
  {
    id: "pallof-press",
    name: "Pallof Press Anti-Rotação",
    muscleGroup: "Core",
    secondaryMuscles: [],
    category: "core",
    limbZone: "lower",
    standardFactor: 0.32,
    equipment: "Cabo",
  },
  {
    id: "weighted-plank",
    name: "Prancha Isométrica com Anilha",
    muscleGroup: "Core",
    secondaryMuscles: [],
    category: "core",
    limbZone: "lower",
    standardFactor: 0.36,
    equipment: "Peso Corporal",
  },

  // Panturrilhas (5)
  {
    id: "standing-calf-raise",
    name: "Panturrilha em Pé Máquina",
    muscleGroup: "Panturrilhas",
    secondaryMuscles: [],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.45,
    equipment: "Máquina",
  },
  {
    id: "seated-calf-raise",
    name: "Panturrilha Sentado Sóleo",
    muscleGroup: "Panturrilhas",
    secondaryMuscles: [],
    category: "legs",
    limbZone: "lower",
    standardFactor: 0.85,
    equipment: "Máquina",
  },
  {
    id: "leg-press-calf-raise",
    name: "Panturrilha no Leg Press 45°",
    muscleGroup: "Panturrilhas",
    secondaryMuscles: [],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.9,
    equipment: "Máquina",
  },
  {
    id: "smith-calf-raise",
    name: "Panturrilha no Smith com Step",
    muscleGroup: "Panturrilhas",
    secondaryMuscles: [],
    category: "legs",
    limbZone: "lower",
    standardFactor: 1.35,
    equipment: "Máquina",
  },
  {
    id: "single-leg-calf-raise",
    name: "Panturrilha Unilateral com Halter",
    muscleGroup: "Panturrilhas",
    secondaryMuscles: [],
    category: "legs",
    limbZone: "lower",
    standardFactor: 0.35,
    equipment: "Halteres",
  },
];

export const EXERCISE_MAP: Record<string, ExerciseDefinition> = Object.fromEntries(
  EXERCISE_CATALOG.map((ex) => [ex.id, ex])
);

export const MUSCLE_GROUPS: MuscleGroup[] = [
  "Peitoral",
  "Costas",
  "Ombros",
  "Quadríceps",
  "Posterior / Glúteos",
  "Bíceps",
  "Tríceps",
  "Core",
  "Panturrilhas",
];

// ============================================================================
// TACTICAL SFX PLAYER
// ============================================================================

export function playTacticalSfx(sound: TacticalSound, enabled = true): void {
  if (!enabled || typeof window === "undefined") return;
  try {
    const audio = new Audio(`/sfx/${sound}.wav`);
    audio.volume = sound === "set-confirm" ? 0.36 : 0.48;
    void audio.play().catch(() => {
      // Ignore browser autoplay restrictions silently
    });
  } catch {
    // Ignore audio initialization failure silently
  }
}

// ============================================================================
// 1. NUTRITION ENGINE (Mifflin-St Jeor + TDEE + Macros)
// ============================================================================

export function calculateNutritionPlan(profile: AthleteProfile): NutritionPlan {
  const base =
    10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age;
  const bmr = Math.round(profile.sex === "male" ? base + 5 : base - 161);
  const tdee = Math.round(bmr * profile.activityFactor);

  let targetCalories = tdee;
  if (profile.goal === "cutting") {
    targetCalories = Math.max(Math.round(bmr * 1.05), tdee - 450);
  } else if (profile.goal === "bulking") {
    targetCalories = tdee + 300;
  }

  const proteinPerKg = profile.goal === "cutting" ? 2.2 : 2.0;
  const proteinGrams = Math.round(profile.weightKg * proteinPerKg);
  const fatGrams = Math.round(profile.weightKg * 0.85);
  const remainingKcal =
    targetCalories - (proteinGrams * 4 + fatGrams * 9);
  const carbGrams = Math.max(50, Math.round(remainingKcal / 4));

  return {
    bmr,
    tdee,
    targetCalories,
    proteinGrams,
    fatGrams,
    carbGrams,
  };
}

// ============================================================================
// 2. PERFORMANCE ENGINE (e1RM, Volume, Relative Strength)
// ============================================================================

export function calculateE1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  const effectiveReps = Math.min(reps, 20);
  return Math.round(weightKg * (1 + effectiveReps / 30) * 10) / 10;
}

export function calculateRelativeStrength(
  e1rm: number,
  bodyweightKg: number
): number {
  if (bodyweightKg <= 0 || e1rm <= 0) return 0;
  return Math.round((e1rm / bodyweightKg) * 100) / 100;
}

// ============================================================================
// 3. RANKING & GAMIFICATION ENGINE (Bronze -> Lendario, XP, Attributes)
// ============================================================================

export function getTierThresholdRS(
  tier: RankTier,
  exercise: ExerciseDefinition,
  sex: BiologicalSex
): number {
  const sexZoneFactor =
    sex === "male" ? 1.0 : exercise.limbZone === "upper" ? 0.68 : 0.78;
  return (
    RANK_META[tier].baseMultiplier * exercise.standardFactor * sexZoneFactor
  );
}

export function classifyExerciseRank(
  e1rm: number,
  bodyweightKg: number,
  sex: BiologicalSex,
  exercise: ExerciseDefinition
): RankClassification {
  const rs = calculateRelativeStrength(e1rm, bodyweightKg);
  const thresholds = RANK_ORDER.map((tier) => ({
    tier,
    rs: getTierThresholdRS(tier, exercise, sex),
  }));

  const bronzeRS = thresholds[0].rs;
  const legendaryRS = thresholds[thresholds.length - 1].rs;

  // Legendary or beyond
  if (rs >= legendaryRS) {
    return {
      tier: "legendary",
      tierName: RANK_META.legendary.name,
      division: "I",
      label: "Lendário I",
      color: RANK_META.legendary.color,
      progressPct: 100,
      normalizedScore: 100,
      relativeStrength: rs,
      e1rm,
      nextMilestoneLabel: "Patamar Máximo Atingido",
      e1rmToNextTier: 0,
    };
  }

  // Find active bracket
  let tierIdx = 0;
  for (let i = 0; i < thresholds.length - 1; i++) {
    if (rs >= thresholds[i].rs) {
      tierIdx = i;
    }
  }

  const currentThreshold = thresholds[tierIdx];
  const nextThreshold = thresholds[tierIdx + 1];
  const span = Math.max(0.01, nextThreshold.rs - currentThreshold.rs);
  const rawPct = ((rs - currentThreshold.rs) / span) * 100;
  const progressPct = Math.max(0, Math.min(99, Math.round(rawPct)));

  let division: RankDivision = "III";
  if (progressPct >= 67) division = "I";
  else if (progressPct >= 34) division = "II";

  const tier = currentThreshold.tier;
  const tierMeta = RANK_META[tier];
  const nextMeta = RANK_META[nextThreshold.tier];

  const normalizedScore = Math.max(
    4,
    Math.min(
      99,
      Math.round(((rs - bronzeRS * 0.5) / (legendaryRS - bronzeRS * 0.5)) * 100)
    )
  );

  const nextTargetE1RM =
    Math.round(nextThreshold.rs * bodyweightKg * 10) / 10;
  const e1rmToNextTier = Math.max(
    0,
    Math.round((nextTargetE1RM - e1rm) * 10) / 10
  );

  return {
    tier,
    tierName: tierMeta.name,
    division,
    label: `${tierMeta.name} ${division}`,
    color: tierMeta.color,
    progressPct,
    normalizedScore,
    relativeStrength: rs,
    e1rm,
    nextMilestoneLabel: `${nextMeta.name} III (${nextTargetE1RM} kg)`,
    e1rmToNextTier,
  };
}

export function getBestE1RMByExercise(
  workouts: WorkoutSession[]
): Record<string, number> {
  const best: Record<string, number> = {};
  for (const session of workouts) {
    for (const set of session.sets) {
      if ((best[set.exerciseId] ?? 0) < set.e1rm) {
        best[set.exerciseId] = set.e1rm;
      }
    }
  }
  return best;
}

export function getLastSetForExercise(
  workouts: WorkoutSession[],
  exerciseId: string
): WorkoutSetEntry | null {
  const sorted = [...workouts].sort((a, b) => b.date.localeCompare(a.date));
  for (const session of sorted) {
    for (let i = session.sets.length - 1; i >= 0; i--) {
      if (session.sets[i].exerciseId === exerciseId) {
        return session.sets[i];
      }
    }
  }
  return null;
}

export function calculateOverallAthleteRank(
  workouts: WorkoutSession[],
  profile: AthleteProfile
): RankClassification {
  const bestMap = getBestE1RMByExercise(workouts);
  const classifications: RankClassification[] = [];

  for (const [exerciseId, e1rm] of Object.entries(bestMap)) {
    const ex = EXERCISE_MAP[exerciseId];
    if (!ex || e1rm <= 0) continue;
    classifications.push(
      classifyExerciseRank(e1rm, profile.weightKg, profile.sex, ex)
    );
  }

  if (classifications.length === 0) {
    return {
      tier: "bronze",
      tierName: "Bronze",
      division: "III",
      label: "Bronze III",
      color: RANK_META.bronze.color,
      progressPct: 0,
      normalizedScore: 0,
      relativeStrength: 0,
      e1rm: 0,
      nextMilestoneLabel: "Prata III",
      e1rmToNextTier: 0,
    };
  }

  // Pick top up to 6 exercises representing strength profile
  const topScores = [...classifications]
    .sort((a, b) => b.normalizedScore - a.normalizedScore)
    .slice(0, 6);
  const avgScore = Math.round(
    topScores.reduce((acc, c) => acc + c.normalizedScore, 0) / topScores.length
  );

  // Map 0..100 overall score into 6 tiers
  const tierThresholds: Array<{ tier: RankTier; min: number; max: number }> = [
    { tier: "bronze", min: 0, max: 22 },
    { tier: "silver", min: 22, max: 40 },
    { tier: "gold", min: 40, max: 60 },
    { tier: "platinum", min: 60, max: 78 },
    { tier: "diamond", min: 78, max: 93 },
    { tier: "legendary", min: 93, max: 100 },
  ];

  const active =
    tierThresholds.find((t) => avgScore < t.max) ??
    tierThresholds[tierThresholds.length - 1];
  const span = Math.max(1, active.max - active.min);
  const progressPct =
    active.tier === "legendary"
      ? 100
      : Math.max(0, Math.min(99, Math.round(((avgScore - active.min) / span) * 100)));

  let division: RankDivision = "III";
  if (active.tier === "legendary" || progressPct >= 67) division = "I";
  else if (progressPct >= 34) division = "II";

  const tierMeta = RANK_META[active.tier];
  const nextTierIdx = Math.min(
    RANK_ORDER.length - 1,
    RANK_ORDER.indexOf(active.tier) + 1
  );
  const nextTier = RANK_ORDER[nextTierIdx];

  return {
    tier: active.tier,
    tierName: tierMeta.name,
    division,
    label: `${tierMeta.name} ${division}`,
    color: tierMeta.color,
    progressPct,
    normalizedScore: avgScore,
    relativeStrength:
      Math.round(
        (topScores.reduce((acc, c) => acc + c.relativeStrength, 0) /
          topScores.length) *
          100
      ) / 100,
    e1rm: Math.round(
      topScores.reduce((acc, c) => acc + c.e1rm, 0) / topScores.length
    ),
    nextMilestoneLabel:
      active.tier === "legendary"
        ? "Patamar Máximo"
        : `${RANK_META[nextTier].name} III`,
    e1rmToNextTier: 0,
  };
}

export function calculateTotalXpAndLevel(state: SystemState): {
  totalXp: number;
  level: number;
  currentLevelFloorXp: number;
  nextLevelXp: number;
  levelProgressPct: number;
} {
  let setCount = 0;
  let prCount = 0;
  const exerciseBest: Record<string, number> = {};

  const chronological = [...state.workouts].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  for (const session of chronological) {
    for (const set of session.sets) {
      setCount += 1;
      const prev = exerciseBest[set.exerciseId] ?? 0;
      if (set.e1rm > prev) {
        if (prev > 0) prCount += 1;
        exerciseBest[set.exerciseId] = set.e1rm;
      }
    }
  }

  const sessionXp =
    chronological.filter((s) => s.sets.length > 0).length * 25;
  const setXp = setCount * 5;
  const prXp = prCount * 50;
  const checkinXp = state.checkins.length * 60;

  const totalXp = sessionXp + setXp + prXp + checkinXp + state.bonusXp;
  const level = Math.floor(Math.sqrt(totalXp / 100)) + 1;
  const currentLevelFloorXp = Math.pow(level - 1, 2) * 100;
  const nextLevelXp = Math.pow(level, 2) * 100;
  const span = Math.max(1, nextLevelXp - currentLevelFloorXp);
  const levelProgressPct = Math.min(
    100,
    Math.round(((totalXp - currentLevelFloorXp) / span) * 100)
  );

  return {
    totalXp,
    level,
    currentLevelFloorXp,
    nextLevelXp,
    levelProgressPct,
  };
}

function isoDateDaysAgo(daysAgo: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export function getWeeklyMuscleVolume(
  workouts: WorkoutSession[],
  days = 7
): Record<MuscleGroup, number> {
  const cutoff = isoDateDaysAgo(days);
  const counts: Record<MuscleGroup, number> = {
    Peitoral: 0,
    Costas: 0,
    Ombros: 0,
    Quadríceps: 0,
    "Posterior / Glúteos": 0,
    Bíceps: 0,
    Tríceps: 0,
    Core: 0,
    Panturrilhas: 0,
  };

  for (const session of workouts) {
    if (session.date < cutoff) continue;
    for (const set of session.sets) {
      const ex = EXERCISE_MAP[set.exerciseId];
      if (!ex) continue;
      counts[ex.muscleGroup] += 1;
      for (const sec of ex.secondaryMuscles) {
        counts[sec] += 0.5;
      }
    }
  }

  for (const group of MUSCLE_GROUPS) {
    counts[group] = Math.round(counts[group]);
  }
  return counts;
}

export function calculateAttributeRadar(
  state: SystemState,
  nutrition: NutritionPlan
): AttributeRadarPoint[] {
  const overall = calculateOverallAthleteRank(state.workouts, state.profile);
  const forScore = Math.max(15, overall.normalizedScore);

  const cutoff28 = isoDateDaysAgo(28);
  const recentSessions = state.workouts.filter(
    (w) => w.date >= cutoff28 && w.sets.length > 0
  );
  const totalSets4w = recentSessions.reduce(
    (acc, w) => acc + w.sets.length,
    0
  );
  const avgWeeklySets = totalSets4w / 4;
  const volScore = Math.min(100, Math.round((avgWeeklySets / 64) * 100));

  const target4w = Math.max(1, state.profile.targetSessionsPerWeek * 4);
  const conScore = Math.min(
    100,
    Math.round((recentSessions.length / target4w) * 100)
  );

  // Structural balance across push / pull / legs / core
  const catSets: Record<ExerciseCategory, number> = {
    push: 0,
    pull: 0,
    legs: 0,
    core: 0,
  };
  for (const session of recentSessions) {
    for (const set of session.sets) {
      const ex = EXERCISE_MAP[set.exerciseId];
      if (ex) catSets[ex.category] += 1;
    }
  }
  const pushPullRatio =
    catSets.push + catSets.pull > 0
      ? Math.min(catSets.push, catSets.pull) /
        Math.max(1, Math.max(catSets.push, catSets.pull))
      : 0.5;
  const legsShare =
    totalSets4w > 0 ? Math.min(1, catSets.legs / (totalSets4w * 0.28)) : 0.4;
  const coreBonus = catSets.core >= 4 ? 1 : catSets.core / 4;
  const equScore = Math.min(
    100,
    Math.round((pushPullRatio * 0.45 + legsShare * 0.4 + coreBonus * 0.15) * 100)
  );

  // Nutritional precision from latest check-in
  const latestCheckin = [...state.checkins].sort((a, b) =>
    b.date.localeCompare(a.date)
  )[0];
  let nutScore = 55;
  if (latestCheckin) {
    const kcalDiff = Math.abs(
      latestCheckin.avgDailyCalories - nutrition.targetCalories
    );
    const deviationPct = kcalDiff / Math.max(1, nutrition.targetCalories);
    nutScore = Math.max(25, Math.min(100, Math.round((1 - deviationPct * 2.4) * 100)));
  }

  return [
    { code: "FOR", label: "Força Máxima", value: forScore, fullMark: 100 },
    { code: "VOL", label: "Capacidade Volume", value: volScore, fullMark: 100 },
    { code: "CON", label: "Consistência", value: conScore, fullMark: 100 },
    { code: "EQU", label: "Equilíbrio", value: equScore, fullMark: 100 },
    { code: "NUT", label: "Precisão Metabólica", value: nutScore, fullMark: 100 },
  ];
}

// ============================================================================
// 4. GOAL ENGINE & PROGRESSION INTELLIGENCE
// ============================================================================

export function evaluateGoalFeasibility(
  currentE1RM: number,
  targetE1RM: number,
  weeks: number,
  currentTier: RankTier
): {
  weeklyPctRequired: number;
  feasibility: "Alta" | "Moderada" | "Agressiva" | "Inviável";
} {
  if (currentE1RM <= 0 || targetE1RM <= currentE1RM || weeks <= 0) {
    return { weeklyPctRequired: 0, feasibility: "Alta" };
  }
  const weeklyPctRequired =
    Math.round(
      (((targetE1RM - currentE1RM) / currentE1RM / weeks) * 100) * 100
    ) / 100;

  let thresholds = { high: 1.5, mod: 2.5, agg: 3.5 };
  if (currentTier === "gold" || currentTier === "platinum") {
    thresholds = { high: 0.6, mod: 1.0, agg: 1.6 };
  } else if (currentTier === "diamond" || currentTier === "legendary") {
    thresholds = { high: 0.25, mod: 0.45, agg: 0.75 };
  }

  let feasibility: "Alta" | "Moderada" | "Agressiva" | "Inviável" = "Inviável";
  if (weeklyPctRequired <= thresholds.high) feasibility = "Alta";
  else if (weeklyPctRequired <= thresholds.mod) feasibility = "Moderada";
  else if (weeklyPctRequired <= thresholds.agg) feasibility = "Agressiva";

  return { weeklyPctRequired, feasibility };
}

export function generateGoalCheckpoints(
  currentE1RM: number,
  targetE1RM: number,
  weeks: number
): GoalCheckpoint[] {
  const delta = Math.max(0, targetE1RM - currentE1RM);
  const w1 = Math.max(1, Math.round(weeks * 0.33));
  const w2 = Math.max(w1 + 1, Math.round(weeks * 0.66));
  const w3 = Math.max(w2 + 1, weeks);
  return [
    {
      week: w1,
      targetE1RM: Math.round((currentE1RM + delta * 0.4) * 10) / 10,
      sharePct: 40,
    },
    {
      week: w2,
      targetE1RM: Math.round((currentE1RM + delta * 0.73) * 10) / 10,
      sharePct: 73,
    },
    {
      week: w3,
      targetE1RM: Math.round(targetE1RM * 10) / 10,
      sharePct: 100,
    },
  ];
}

export function detectSystemAlerts(
  state: SystemState,
  nutrition: NutritionPlan
): SystemAlert[] {
  const alerts: SystemAlert[] = [];
  const cutoff14 = isoDateDaysAgo(14);

  // Collect weekly buckets per exercise
  const exerciseHistory: Record<
    string,
    Array<{ date: string; bestE1RM: number }>
  > = {};

  const chronological = [...state.workouts].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  for (const session of chronological) {
    const sessionBest: Record<string, number> = {};
    for (const set of session.sets) {
      if ((sessionBest[set.exerciseId] ?? 0) < set.e1rm) {
        sessionBest[set.exerciseId] = set.e1rm;
      }
    }
    for (const [exerciseId, bestE1RM] of Object.entries(sessionBest)) {
      exerciseHistory[exerciseId] ??= [];
      exerciseHistory[exerciseId].push({ date: session.date, bestE1RM });
    }
  }

  // 1. Deceleration Detection (>= 3 sessions spanning >= 3 weeks, last 14d <= priorBest * 1.005)
  for (const [exerciseId, entries] of Object.entries(exerciseHistory)) {
    const recentEntries = entries.filter((e) => e.date >= cutoff14);
    const priorEntries = entries.filter((e) => e.date < cutoff14);
    if (entries.length >= 3 && recentEntries.length >= 1 && priorEntries.length >= 2) {
      const priorBest = Math.max(...priorEntries.map((e) => e.bestE1RM));
      const recentBest = Math.max(...recentEntries.map((e) => e.bestE1RM));
      if (recentBest < priorBest * 1.005) {
        const ex = EXERCISE_MAP[exerciseId];
        if (ex) {
          alerts.push({
            id: `decel-${exerciseId}`,
            severity: "warning",
            tag: "DESACELERAÇÃO DETECTADA",
            exerciseId,
            message: `${ex.name} estabilizado em ${recentBest.toFixed(1)} kg de e1RM frente ao teto prévio de ${priorBest.toFixed(1)} kg. Considere deload de 1 semana ou ajuste calórico no check-in.`,
          });
        }
      }
    }
  }

  // 2. Latest PR Alert
  const latestSession = chronological[chronological.length - 1];
  if (latestSession) {
    for (const set of latestSession.sets) {
      const histBefore = (exerciseHistory[set.exerciseId] ?? []).filter(
        (e) => e.date < latestSession.date
      );
      if (histBefore.length > 0) {
        const priorBest = Math.max(...histBefore.map((e) => e.bestE1RM));
        if (set.e1rm > priorBest) {
          const ex = EXERCISE_MAP[set.exerciseId];
          if (ex) {
            const pct = (((set.e1rm - priorBest) / priorBest) * 100).toFixed(1);
            const rank = classifyExerciseRank(
              set.e1rm,
              state.profile.weightKg,
              state.profile.sex,
              ex
            );
            alerts.push({
              id: `pr-${latestSession.id}-${set.exerciseId}`,
              severity: "positive",
              tag: "RECORDE RECENTE",
              exerciseId: ex.id,
              message: `${ex.name} · e1RM elevado para ${set.e1rm.toFixed(1)} kg (+${pct}%). Classificação atual: ${rank.label}.`,
            });
            break;
          }
        }
      }
    }
  }

  // 3. Adherence / Metabolic Briefing
  const cutoff7 = isoDateDaysAgo(7);
  const sessionsLast7d = state.workouts.filter(
    (w) => w.date >= cutoff7 && w.sets.length > 0
  ).length;
  alerts.push({
    id: "adherence-status",
    severity: "system",
    tag: "TELEMETRIA SEMANAL",
    message: `Aderência nos últimos 7 dias: ${sessionsLast7d}/${state.profile.targetSessionsPerWeek} sessões concluídas. Alvo metabólico ativo: ${nutrition.targetCalories.toLocaleString("pt-BR")} kcal/dia.`,
  });

  return alerts;
}

export function evaluateCheckinVerdict(
  previousCheckins: WeeklyCheckin[],
  newWeightKg: number,
  avgDailyCalories: number,
  sessionsCompleted: number,
  recoveryScore: number,
  profile: AthleteProfile,
  nutrition: NutritionPlan,
  hasPlateau: boolean
): { verdictLines: string[]; suggestedCalorieDelta: number } {
  const sortedPrev = [...previousCheckins].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  const lastCheckin = sortedPrev[0];
  const weightDelta = lastCheckin
    ? Math.round((newWeightKg - lastCheckin.weightKg) * 100) / 100
    : 0;

  let suggestedCalorieDelta = 0;
  let trendMsg = `VARIAÇÃO PONDERAL · ${weightDelta >= 0 ? "+" : ""}${weightDelta.toFixed(2)} kg na janela semanal.`;

  if (profile.goal === "bulking") {
    if (lastCheckin && weightDelta < 0.1) {
      suggestedCalorieDelta = 150;
      trendMsg = `TAXA DE GANHO ABAIXO DO ALVO · ${weightDelta >= 0 ? "+" : ""}${weightDelta.toFixed(2)} kg/sem (alvo: +0.15 a +0.40 kg). Ajuste sugerido: +150 kcal/dia.`;
    } else if (lastCheckin && weightDelta > 0.55) {
      suggestedCalorieDelta = -150;
      trendMsg = `GANHO ACELERADO DETECTADO · +${weightDelta.toFixed(2)} kg/sem acima da banda limpa. Ajuste sugerido: -150 kcal/dia.`;
    } else {
      trendMsg = `SUPERÁVIT CALIBRADO · Variação de ${weightDelta >= 0 ? "+" : ""}${weightDelta.toFixed(2)} kg/sem dentro da zona de hipertrofia limpa.`;
    }
  } else if (profile.goal === "cutting") {
    if (lastCheckin && weightDelta > -0.2) {
      suggestedCalorieDelta = -150;
      trendMsg = `DÉFICIT ESTAGNADO · Variação de ${weightDelta >= 0 ? "+" : ""}${weightDelta.toFixed(2)} kg/sem (alvo: -0.25 a -0.65 kg). Ajuste sugerido: -150 kcal/dia.`;
    } else if (lastCheckin && weightDelta < -0.85) {
      suggestedCalorieDelta = 150;
      trendMsg = `QUEDA ACENTUADA DE PESO · ${weightDelta.toFixed(2)} kg/sem eleva risco de perda de força. Ajuste sugerido: +150 kcal/dia.`;
    } else {
      trendMsg = `DÉFICIT EFICIENTE · Redução controlada de ${weightDelta.toFixed(2)} kg/sem preservando força relativa.`;
    }
  } else {
    if (lastCheckin && Math.abs(weightDelta) > 0.25) {
      suggestedCalorieDelta = weightDelta > 0 ? -100 : 100;
      trendMsg = `DESVIO DE MANUTENÇÃO · Variação de ${weightDelta >= 0 ? "+" : ""}${weightDelta.toFixed(2)} kg/sem. Ajuste sugerido: ${suggestedCalorieDelta > 0 ? "+" : ""}${suggestedCalorieDelta} kcal/dia.`;
    } else {
      trendMsg = `HOMEOSTASE ESTÁVEL · Peso mantido dentro da margem de ±0.25 kg/sem.`;
    }
  }

  const kcalDiff = avgDailyCalories - nutrition.targetCalories;
  const adherenceMsg = `ADERÊNCIA OPERACIONAL · ${sessionsCompleted}/${profile.targetSessionsPerWeek} sessões e média de ${avgDailyCalories.toLocaleString("pt-BR")} kcal (${kcalDiff >= 0 ? "+" : ""}${kcalDiff} kcal vs meta).`;

  const recoveryMsg =
    recoveryScore <= 2 || hasPlateau
      ? `ALERTA DE RECUPERAÇÃO · Índice ${recoveryScore}/5${hasPlateau ? " com desaceleração ativa de e1RM" : ""}. Priorize sono >= 7.5h e reduza 1 série isolada na próxima sessão.`
      : `PRONTIDÃO NEURAL · Recuperação ${recoveryScore}/5 adequada para progressão linear na próxima semana.`;

  return {
    verdictLines: [trendMsg, adherenceMsg, recoveryMsg],
    suggestedCalorieDelta,
  };
}

// ============================================================================
// REALISTIC DEMO SEED & LOCAL PERSISTENCE (athletic_system_v1)
// ============================================================================

const STORAGE_KEY = "athletic_system_v1";

function makeSet(
  id: string,
  exerciseId: string,
  weightKg: number,
  reps: number,
  date: string
): WorkoutSetEntry {
  const e1rm = calculateE1RM(weightKg, reps);
  return {
    id,
    exerciseId,
    weightKg,
    reps,
    e1rm,
    volume: Math.round(weightKg * reps),
    createdAt: `${date}T19:30:00.000Z`,
  };
}

function buildInitialSeedState(): SystemState {
  const profile: AthleteProfile = {
    name: "Lucas V.",
    age: 26,
    heightCm: 178,
    weightKg: 81.4,
    sex: "male",
    activityFactor: 1.55,
    goal: "bulking",
    targetSessionsPerWeek: 4,
    soundEnabled: true,
  };

  // 6 weeks of workouts anchored relative to today so 7d / 14d / 28d windows work live
  const workouts: WorkoutSession[] = [
    {
      id: "w-1",
      date: isoDateDaysAgo(38),
      label: "Upper A · Força Empurrar/Puxar",
      sets: [
        makeSet("s-1", "bench-press-barbell", 80, 6, isoDateDaysAgo(38)),
        makeSet("s-2", "bench-press-barbell", 82.5, 5, isoDateDaysAgo(38)),
        makeSet("s-3", "barbell-row", 72.5, 8, isoDateDaysAgo(38)),
        makeSet("s-4", "overhead-press", 50, 6, isoDateDaysAgo(38)),
        makeSet("s-5", "triceps-rope-pushdown", 35, 10, isoDateDaysAgo(38)),
      ],
    },
    {
      id: "w-2",
      date: isoDateDaysAgo(35),
      label: "Lower A · Base Agachamento",
      sets: [
        makeSet("s-6", "barbell-squat", 112.5, 6, isoDateDaysAgo(35)),
        makeSet("s-7", "barbell-squat", 115, 6, isoDateDaysAgo(35)),
        makeSet("s-8", "romanian-deadlift", 100, 8, isoDateDaysAgo(35)),
        makeSet("s-9", "standing-calf-raise", 90, 12, isoDateDaysAgo(35)),
        makeSet("s-10", "cable-crunch", 45, 12, isoDateDaysAgo(35)),
      ],
    },
    {
      id: "w-3",
      date: isoDateDaysAgo(29),
      label: "Upper B · Densidade Dorsal & Ombro",
      sets: [
        makeSet("s-11", "weighted-pullup", 90, 6, isoDateDaysAgo(29)),
        makeSet("s-12", "incline-dumbbell-press", 64, 8, isoDateDaysAgo(29)),
        makeSet("s-13", "barbell-row", 75, 8, isoDateDaysAgo(29)),
        makeSet("s-14", "lateral-raise-dumbbell", 24, 12, isoDateDaysAgo(29)),
        makeSet("s-15", "ez-bar-curl", 38, 10, isoDateDaysAgo(29)),
      ],
    },
    {
      id: "w-4",
      date: isoDateDaysAgo(24),
      label: "Lower B · Terra & Cadeia Posterior",
      sets: [
        makeSet("s-16", "deadlift", 135, 5, isoDateDaysAgo(24)),
        makeSet("s-17", "barbell-squat", 116.5, 6, isoDateDaysAgo(24)), // peak 139.8 ~ 140.0
        makeSet("s-18", "leg-press-45", 200, 10, isoDateDaysAgo(24)),
        makeSet("s-19", "seated-leg-curl", 60, 10, isoDateDaysAgo(24)),
      ],
    },
    {
      id: "w-5",
      date: isoDateDaysAgo(20),
      label: "Upper A · Progressão Supino",
      sets: [
        makeSet("s-20", "bench-press-barbell", 85, 6, isoDateDaysAgo(20)),
        makeSet("s-21", "overhead-press", 52.5, 6, isoDateDaysAgo(20)),
        makeSet("s-22", "lat-pulldown", 75, 8, isoDateDaysAgo(20)),
        makeSet("s-23", "triceps-pushdown-bar", 42.5, 10, isoDateDaysAgo(20)),
        makeSet("s-24", "hammer-curl", 36, 10, isoDateDaysAgo(20)),
      ],
    },
    {
      id: "w-6",
      date: isoDateDaysAgo(16),
      label: "Lower A · Força Primária",
      sets: [
        makeSet("s-25", "barbell-squat", 120, 5, isoDateDaysAgo(16)), // 140.0 kg e1RM peak before 14d window
        makeSet("s-26", "leg-press-45", 210, 10, isoDateDaysAgo(16)),
        makeSet("s-27", "lying-leg-curl", 50, 10, isoDateDaysAgo(16)),
        makeSet("s-28", "cable-crunch", 50, 12, isoDateDaysAgo(16)),
      ],
    },
    {
      id: "w-7",
      date: isoDateDaysAgo(12),
      label: "Upper B · Pull & Press",
      sets: [
        makeSet("s-29", "weighted-pullup", 92.5, 6, isoDateDaysAgo(12)),
        makeSet("s-30", "bench-press-barbell", 87.5, 6, isoDateDaysAgo(12)),
        makeSet("s-31", "barbell-row", 77.5, 8, isoDateDaysAgo(12)),
        makeSet("s-32", "face-pull", 30, 12, isoDateDaysAgo(12)),
      ],
    },
    {
      id: "w-8",
      date: isoDateDaysAgo(9),
      label: "Lower B · Terra & Quadríceps",
      sets: [
        makeSet("s-33", "deadlift", 142.5, 5, isoDateDaysAgo(9)),
        makeSet("s-34", "barbell-squat", 115, 6, isoDateDaysAgo(9)), // 138.0 < 140.0 * 1.005 (triggers deceleration)
        makeSet("s-35", "leg-extension", 75, 12, isoDateDaysAgo(9)),
        makeSet("s-36", "standing-calf-raise", 95, 12, isoDateDaysAgo(9)),
      ],
    },
    {
      id: "w-9",
      date: isoDateDaysAgo(5),
      label: "Upper A · Pico Supino",
      sets: [
        makeSet("s-37", "bench-press-barbell", 90, 6, isoDateDaysAgo(5)), // 108.0 kg PR
        makeSet("s-38", "incline-dumbbell-press", 68, 8, isoDateDaysAgo(5)),
        makeSet("s-39", "overhead-press", 55, 6, isoDateDaysAgo(5)),
        makeSet("s-40", "seated-cable-row", 75, 10, isoDateDaysAgo(5)),
        makeSet("s-41", "triceps-rope-pushdown", 37.5, 10, isoDateDaysAgo(5)),
        makeSet("s-42", "barbell-curl", 40, 8, isoDateDaysAgo(5)),
      ],
    },
    {
      id: "w-10",
      date: isoDateDaysAgo(2),
      label: "Lower A · Monitoramento Agachamento",
      sets: [
        makeSet("s-43", "barbell-squat", 117.5, 5, isoDateDaysAgo(2)), // 137.1 kg (stalled < 140.0)
        makeSet("s-44", "romanian-deadlift", 107.5, 8, isoDateDaysAgo(2)),
        makeSet("s-45", "leg-press-45", 220, 10, isoDateDaysAgo(2)),
        makeSet("s-46", "seated-leg-curl", 65, 10, isoDateDaysAgo(2)),
        makeSet("s-47", "hanging-leg-raise", 18, 12, isoDateDaysAgo(2)),
        makeSet("s-48", "standing-calf-raise", 100, 12, isoDateDaysAgo(2)),
      ],
    },
    {
      id: "w-11",
      date: isoDateDaysAgo(1),
      label: "Upper B · Volume Costas & Braços",
      sets: [
        makeSet("s-49", "weighted-pullup", 95, 6, isoDateDaysAgo(1)),
        makeSet("s-50", "barbell-row", 80, 8, isoDateDaysAgo(1)),
        makeSet("s-51", "lateral-raise-dumbbell", 26, 12, isoDateDaysAgo(1)),
        makeSet("s-52", "ez-bar-curl", 40, 10, isoDateDaysAgo(1)),
        makeSet("s-53", "overhead-cable-extension", 35, 10, isoDateDaysAgo(1)),
      ],
    },
  ];

  const benchGoalCheckpoints = generateGoalCheckpoints(108, 118, 10);
  const squatGoalCheckpoints = generateGoalCheckpoints(140, 155, 12);

  const goals: StrengthGoal[] = [
    {
      id: "g-1",
      exerciseId: "bench-press-barbell",
      baselineE1RM: 108.0,
      targetE1RM: 118.0,
      weeks: 10,
      createdAt: isoDateDaysAgo(10),
      ...evaluateGoalFeasibility(108.0, 118.0, 10, "gold"),
      checkpoints: benchGoalCheckpoints,
    },
    {
      id: "g-2",
      exerciseId: "barbell-squat",
      baselineE1RM: 140.0,
      targetE1RM: 155.0,
      weeks: 12,
      createdAt: isoDateDaysAgo(16),
      ...evaluateGoalFeasibility(140.0, 155.0, 12, "gold"),
      checkpoints: squatGoalCheckpoints,
    },
  ];

  const checkins: WeeklyCheckin[] = [
    {
      id: "c-1",
      date: isoDateDaysAgo(28),
      weightKg: 80.2,
      avgDailyCalories: 3020,
      sessionsCompleted: 4,
      recoveryScore: 4,
      suggestedCalorieDelta: 0,
      verdictLines: [
        "BASE METABÓLICA ESTABELECIDA · Peso inicial de ciclo em 80.20 kg.",
        "ADERÊNCIA OPERACIONAL · 4/4 sessões e média de 3.020 kcal.",
        "PRONTIDÃO NEURAL · Recuperação 4/5 adequada para progressão.",
      ],
    },
    {
      id: "c-2",
      date: isoDateDaysAgo(21),
      weightKg: 80.5,
      avgDailyCalories: 3060,
      sessionsCompleted: 4,
      recoveryScore: 4,
      suggestedCalorieDelta: 0,
      verdictLines: [
        "SUPERÁVIT CALIBRADO · Variação de +0.30 kg/sem dentro da zona de hipertrofia limpa.",
        "ADERÊNCIA OPERACIONAL · 4/4 sessões e média de 3.060 kcal.",
        "PRONTIDÃO NEURAL · Recuperação 4/5 adequada para progressão.",
      ],
    },
    {
      id: "c-3",
      date: isoDateDaysAgo(14),
      weightKg: 80.9,
      avgDailyCalories: 3090,
      sessionsCompleted: 4,
      recoveryScore: 4,
      suggestedCalorieDelta: 0,
      verdictLines: [
        "SUPERÁVIT CALIBRADO · Variação de +0.40 kg/sem dentro da zona de hipertrofia limpa.",
        "ADERÊNCIA OPERACIONAL · 4/4 sessões e média de 3.090 kcal.",
        "PRONTIDÃO NEURAL · Recuperação 4/5 adequada para progressão.",
      ],
    },
    {
      id: "c-4",
      date: isoDateDaysAgo(7),
      weightKg: 81.1,
      avgDailyCalories: 3050,
      sessionsCompleted: 3,
      recoveryScore: 3,
      suggestedCalorieDelta: 0,
      verdictLines: [
        "SUPERÁVIT CALIBRADO · Variação de +0.20 kg/sem dentro da zona de hipertrofia limpa.",
        "ADERÊNCIA OPERACIONAL · 3/4 sessões e média de 3.050 kcal.",
        "PRONTIDÃO NEURAL · Recuperação 3/5 adequada para progressão.",
      ],
    },
    {
      id: "c-5",
      date: isoDateDaysAgo(1),
      weightKg: 81.4,
      avgDailyCalories: 3080,
      sessionsCompleted: 4,
      recoveryScore: 3,
      suggestedCalorieDelta: 0,
      verdictLines: [
        "SUPERÁVIT CALIBRADO · Variação de +0.30 kg/sem dentro da zona de hipertrofia limpa.",
        "ADERÊNCIA OPERACIONAL · 4/4 sessões e média de 3.080 kcal.",
        "ALERTA DE RECUPERAÇÃO · Índice 3/5 com desaceleração ativa de e1RM no Agachamento Livre.",
      ],
    },
  ];

  return {
    profile,
    workouts,
    goals,
    checkins,
    bonusXp: 360, // prior rank-ups earned during the 6-week block
  };
}

function loadSystemState(): SystemState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildInitialSeedState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as SystemState;
  } catch {
    return buildInitialSeedState();
  }
}

function saveSystemState(state: SystemState): SystemState {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues gracefully
  }
  return state;
}

// ============================================================================
// HTTP API CLIENT + TANSTACK QUERY HOOKS (WITH OFFLINE FALLBACK)
// ============================================================================

const QUERY_KEY = ["athletic-system-state"] as const;
const HEALTH_KEY = ["athletic-system-health"] as const;
const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");
const API_BASE_URL = configuredApiBaseUrl || (import.meta.env.DEV ? "" : null);

export interface ApiHealthInfo {
  status: "ok";
  database: "postgres" | "sqlite";
  redis: "connected" | "fallback";
  algoVersion: string;
}

class OfflineApiError extends Error {
  constructor() {
    super("Backend API offline");
  }
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  if (API_BASE_URL === null) {
    throw new OfflineApiError();
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new OfflineApiError();
  }

  // Vite returns 502/503/504 when FastAPI upstream is down
  if (res.status === 502 || res.status === 503 || res.status === 504) {
    throw new OfflineApiError();
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Erro HTTP ${res.status}`);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

export function useApiHealth() {
  return useQuery({
    queryKey: HEALTH_KEY,
    queryFn: async (): Promise<ApiHealthInfo | null> => {
      try {
        return await apiRequest<ApiHealthInfo>("/api/health");
      } catch {
        return null;
      }
    },
    retry: false,
    refetchInterval: 15000,
  });
}

export function useAthleteSystem() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: async (): Promise<SystemState> => {
      try {
        const remote = await apiRequest<SystemState>("/api/state");
        return saveSystemState(remote);
      } catch (err) {
        if (err instanceof OfflineApiError) {
          return loadSystemState();
        }
        throw err;
      }
    },
    staleTime: 10000,
  });
}

export function useLogSet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      exerciseId: string;
      weightKg: number;
      reps: number;
    }): Promise<LogSetResult> => {
      try {
        return await apiRequest<LogSetResult>("/api/workouts/sets", {
          method: "POST",
          body: JSON.stringify(input),
        });
      } catch (err) {
        if (!(err instanceof OfflineApiError)) throw err;

        const state = loadSystemState();
        const exercise = EXERCISE_MAP[input.exerciseId];
        if (!exercise) throw new Error("Exercício não encontrado no catálogo.");

        const today = new Date().toISOString().slice(0, 10);
        const bestBeforeMap = getBestE1RMByExercise(state.workouts);
        const previousBestE1RM = bestBeforeMap[input.exerciseId] ?? 0;

        const oldRank = classifyExerciseRank(
          previousBestE1RM,
          state.profile.weightKg,
          state.profile.sex,
          exercise
        );

        const newE1RM = calculateE1RM(input.weightKg, input.reps);
        const isPR = newE1RM > previousBestE1RM;
        const effectiveBest = Math.max(previousBestE1RM, newE1RM);

        const newRank = classifyExerciseRank(
          effectiveBest,
          state.profile.weightKg,
          state.profile.sex,
          exercise
        );

        const rankUp =
          previousBestE1RM > 0 &&
          (newRank.tier !== oldRank.tier || newRank.division !== oldRank.division) &&
          (RANK_META[newRank.tier].order > RANK_META[oldRank.tier].order ||
            (newRank.tier === oldRank.tier &&
              newRank.progressPct > oldRank.progressPct));

        const newSet: WorkoutSetEntry = {
          id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          exerciseId: input.exerciseId,
          weightKg: input.weightKg,
          reps: input.reps,
          e1rm: newE1RM,
          volume: Math.round(input.weightKg * input.reps),
          createdAt: new Date().toISOString(),
        };

        const existingToday = state.workouts.find((w) => w.date === today);
        const sessionNew = !existingToday;

        const updatedWorkouts = existingToday
          ? state.workouts.map((w) =>
              w.date === today ? { ...w, sets: [...w.sets, newSet] } : w
            )
          : [
              ...state.workouts,
              {
                id: `w-${Date.now()}`,
                date: today,
                label: `Sessão Tática · ${exercise.muscleGroup}`,
                sets: [newSet],
              },
            ];

        const xpGained =
          5 +
          (sessionNew ? 25 : 0) +
          (isPR && previousBestE1RM > 0 ? 50 : 0) +
          (rankUp ? 120 : 0);

        saveSystemState({
          ...state,
          workouts: updatedWorkouts,
          bonusXp: state.bonusXp + (rankUp ? 120 : 0),
        });

        return {
          set: newSet,
          xpGained,
          isPR,
          previousBestE1RM,
          rankUp,
          oldRank,
          newRank,
          sessionNew,
          exercise,
        };
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEY });
      void qc.invalidateQueries({ queryKey: HEALTH_KEY });
    },
  });
}

export function useCreateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      exerciseId: string;
      targetE1RM: number;
      weeks: number;
    }): Promise<StrengthGoal> => {
      try {
        return await apiRequest<StrengthGoal>("/api/goals", {
          method: "POST",
          body: JSON.stringify(input),
        });
      } catch (err) {
        if (!(err instanceof OfflineApiError)) throw err;

        const state = loadSystemState();
        const exercise = EXERCISE_MAP[input.exerciseId];
        if (!exercise) throw new Error("Exercício inválido.");

        const bestMap = getBestE1RMByExercise(state.workouts);
        const currentE1RM =
          bestMap[input.exerciseId] ?? Math.round(state.profile.weightKg * 0.6);
        const currentRank = classifyExerciseRank(
          currentE1RM,
          state.profile.weightKg,
          state.profile.sex,
          exercise
        );

        const { feasibility, weeklyPctRequired } = evaluateGoalFeasibility(
          currentE1RM,
          input.targetE1RM,
          input.weeks,
          currentRank.tier
        );

        const goal: StrengthGoal = {
          id: `g-${Date.now()}`,
          exerciseId: input.exerciseId,
          baselineE1RM: currentE1RM,
          targetE1RM: input.targetE1RM,
          weeks: input.weeks,
          createdAt: new Date().toISOString().slice(0, 10),
          feasibility,
          weeklyPctRequired,
          checkpoints: generateGoalCheckpoints(
            currentE1RM,
            input.targetE1RM,
            input.weeks
          ),
        };

        saveSystemState({
          ...state,
          goals: [goal, ...state.goals],
        });
        return goal;
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (goalId: string) => {
      try {
        await apiRequest<void>(`/api/goals/${goalId}`, { method: "DELETE" });
      } catch (err) {
        if (!(err instanceof OfflineApiError)) throw err;
        const state = loadSystemState();
        saveSystemState({
          ...state,
          goals: state.goals.filter((g) => g.id !== goalId),
        });
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export function useSubmitCheckin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      weightKg: number;
      avgDailyCalories: number;
      sessionsCompleted: number;
      recoveryScore: 1 | 2 | 3 | 4 | 5;
    }): Promise<WeeklyCheckin> => {
      try {
        return await apiRequest<WeeklyCheckin>("/api/checkins", {
          method: "POST",
          body: JSON.stringify(input),
        });
      } catch (err) {
        if (!(err instanceof OfflineApiError)) throw err;

        const state = loadSystemState();
        const updatedProfile: AthleteProfile = {
          ...state.profile,
          weightKg: input.weightKg,
        };
        const nutrition = calculateNutritionPlan(updatedProfile);
        const alerts = detectSystemAlerts(state, nutrition);
        const hasPlateau = alerts.some(
          (a) => a.tag === "DESACELERAÇÃO DETECTADA"
        );

        const { verdictLines, suggestedCalorieDelta } = evaluateCheckinVerdict(
          state.checkins,
          input.weightKg,
          input.avgDailyCalories,
          input.sessionsCompleted,
          input.recoveryScore,
          updatedProfile,
          nutrition,
          hasPlateau
        );

        const checkin: WeeklyCheckin = {
          id: `c-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
          weightKg: input.weightKg,
          avgDailyCalories: input.avgDailyCalories,
          sessionsCompleted: input.sessionsCompleted,
          recoveryScore: input.recoveryScore,
          verdictLines,
          suggestedCalorieDelta,
        };

        saveSystemState({
          ...state,
          profile: updatedProfile,
          checkins: [...state.checkins, checkin],
        });

        return checkin;
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<AthleteProfile>): Promise<AthleteProfile> => {
      try {
        return await apiRequest<AthleteProfile>("/api/athlete/profile", {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
      } catch (err) {
        if (!(err instanceof OfflineApiError)) throw err;
        const state = loadSystemState();
        const updated: AthleteProfile = { ...state.profile, ...patch };
        saveSystemState({ ...state, profile: updated });
        return updated;
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}

export function useResetDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<SystemState> => {
      try {
        const remote = await apiRequest<SystemState>("/api/system/reset-demo", {
          method: "POST",
        });
        return saveSystemState(remote);
      } catch (err) {
        if (!(err instanceof OfflineApiError)) throw err;
        const seeded = buildInitialSeedState();
        return saveSystemState(seeded);
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEY });
    },
  });
}
