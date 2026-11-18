import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { Flag, Plus, Trash2 } from "lucide-react";
import {
  EXERCISE_CATALOG,
  EXERCISE_MAP,
  classifyExerciseRank,
  evaluateGoalFeasibility,
  generateGoalCheckpoints,
  getBestE1RMByExercise,
  playTacticalSfx,
  useCreateGoal,
  useDeleteGoal,
  type SystemState,
} from "../api";
import type { SystemToastData } from "../components/SystemNotification";

interface GoalsPageProps {
  state: SystemState;
  onNotify: (toast: SystemToastData) => void;
}

interface GoalFormValues {
  exerciseId: string;
  targetE1RM: number;
  weeks: number;
}

const FEASIBILITY_COLORS = {
  Alta: "#10B981",
  Moderada: "#38BDF8",
  Agressiva: "#F59E0B",
  Inviável: "#EF4444",
} as const;

export function GoalsPage({ state, onNotify }: GoalsPageProps) {
  const bestMap = useMemo(
    () => getBestE1RMByExercise(state.workouts),
    [state.workouts]
  );

  const createGoal = useCreateGoal();
  const deleteGoal = useDeleteGoal();

  const { register, watch, handleSubmit, setValue } = useForm<GoalFormValues>({
    defaultValues: {
      exerciseId: "deadlift",
      targetE1RM: Math.round((bestMap["deadlift"] ?? 140) + 12),
      weeks: 10,
    },
  });

  const watchedExerciseId = watch("exerciseId");
  const watchedTarget = Number(watch("targetE1RM")) || 0;
  const watchedWeeks = Number(watch("weeks")) || 1;

  const selectedExercise = EXERCISE_MAP[watchedExerciseId] ?? EXERCISE_CATALOG[0];
  const currentE1RM =
    bestMap[selectedExercise.id] ??
    Math.round(state.profile.weightKg * 0.65);

  const currentRank = classifyExerciseRank(
    currentE1RM,
    state.profile.weightKg,
    state.profile.sex,
    selectedExercise
  );

  const previewEval = evaluateGoalFeasibility(
    currentE1RM,
    watchedTarget,
    watchedWeeks,
    currentRank.tier
  );

  const previewCheckpoints = generateGoalCheckpoints(
    currentE1RM,
    Math.max(currentE1RM, watchedTarget),
    watchedWeeks
  );

  const onSubmit = async (values: GoalFormValues) => {
    if (values.targetE1RM <= currentE1RM) {
      onNotify({
        id: `goal-err-${Date.now()}`,
        tag: "PARÂMETRO INVÁLIDO",
        tone: "warning",
        message: `Alvo de ${values.targetE1RM} kg deve superar o e1RM atual de ${currentE1RM.toFixed(1)} kg.`,
      });
      return;
    }

    const goal = await createGoal.mutateAsync({
      exerciseId: values.exerciseId,
      targetE1RM: Number(values.targetE1RM),
      weeks: Number(values.weeks),
    });

    playTacticalSfx("checkin-complete", state.profile.soundEnabled);
    onNotify({
      id: goal.id,
      tag: "META REGISTRADA",
      tone: goal.feasibility === "Inviável" ? "warning" : "system",
      message: `${selectedExercise.name} · Alvo ${goal.targetE1RM.toFixed(1)} kg em ${goal.weeks} semanas. Viabilidade: ${goal.feasibility} (+${goal.weeklyPctRequired.toFixed(2)}%/sem). 3 checkpoints definidos.`,
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Create Strength Goal Form */}
      <section className="hud-card p-5 lg:col-span-5">
        <div className="mb-4">
          <p className="font-mono text-[11px] tracking-[0.08em] text-[#526075] uppercase">
            GOAL ENGINE // CHECKPOINTS DETERMINÍSTICOS
          </p>
          <h2 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
            Definir Meta de Performance
          </h2>
        </div>

        <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
          <div>
            <label
              htmlFor="goal-exercise"
              className="font-mono text-[11px] tracking-[0.08em] text-[#94A3B8] uppercase"
            >
              EXERCÍCIO ALVO
            </label>
            <select
              id="goal-exercise"
              {...register("exerciseId", {
                onChange: (e) => {
                  const id = e.target.value as string;
                  const base = bestMap[id] ?? Math.round(state.profile.weightKg * 0.65);
                  setValue("targetE1RM", Math.round(base * 1.1));
                },
              })}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 text-base text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
            >
              {EXERCISE_CATALOG.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.muscleGroup})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="goal-target"
                className="font-mono text-[11px] tracking-[0.08em] text-[#94A3B8] uppercase"
              >
                ALVO e1RM (KG)
              </label>
              <input
                id="goal-target"
                type="number"
                step="0.5"
                {...register("targetE1RM", { valueAsNumber: true, min: 10 })}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 font-mono text-base font-semibold text-[#F4F7FB] tabular-nums focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="goal-weeks"
                className="font-mono text-[11px] tracking-[0.08em] text-[#94A3B8] uppercase"
              >
                PRAZO (SEMANAS)
              </label>
              <input
                id="goal-weeks"
                type="number"
                step="1"
                min="2"
                max="52"
                {...register("weeks", { valueAsNumber: true, min: 2, max: 52 })}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 font-mono text-base font-semibold text-[#F4F7FB] tabular-nums focus:border-[#38BDF8] focus:outline-none"
              />
            </div>
          </div>

          {/* Live Feasibility Preview */}
          <div className="rounded-[10px] border border-white/[0.08] bg-[#080A0F] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-[#526075] uppercase">
                AVALIAÇÃO DE VIABILIDADE
              </span>
              <span
                className="rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold"
                style={{
                  color: FEASIBILITY_COLORS[previewEval.feasibility],
                  borderColor: `${FEASIBILITY_COLORS[previewEval.feasibility]}44`,
                  backgroundColor: `${FEASIBILITY_COLORS[previewEval.feasibility]}15`,
                }}
              >
                {previewEval.feasibility}
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
              <div>
                <span className="text-[#526075]">ATUAL: </span>
                <span className="text-[#F4F7FB]">{currentE1RM.toFixed(1)} kg</span>
              </div>
              <div className="text-right">
                <span className="text-[#526075]">TAXA: </span>
                <span className="text-[#38BDF8]">
                  +{previewEval.weeklyPctRequired.toFixed(2)}%/sem
                </span>
              </div>
            </div>

            <div className="mt-3 border-t border-white/[0.06] pt-2.5">
              <p className="mb-1.5 font-mono text-[10px] text-[#526075] uppercase">
                PRÉVIA DOS 3 CHECKPOINTS
              </p>
              <div className="grid grid-cols-3 gap-2">
                {previewCheckpoints.map((cp, idx) => (
                  <div
                    key={idx}
                    className="rounded-md border border-white/[0.06] bg-[#10141D] p-2 text-center"
                  >
                    <p className="font-mono text-[10px] text-[#94A3B8]">
                      SEM {cp.week}
                    </p>
                    <p className="font-mono text-xs font-semibold text-[#F4F7FB] tabular-nums">
                      {cp.targetE1RM.toFixed(1)} kg
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={createGoal.isPending}
            className="hud-transition flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-[#38BDF8]/45 bg-[#38BDF8]/18 px-4 py-2.5 font-display text-sm font-semibold text-[#F4F7FB] hover:bg-[#38BDF8]/28"
          >
            <Plus className="h-4 w-4 text-[#38BDF8]" />
            Registrar Meta com Checkpoints
          </button>
        </form>
      </section>

      {/* Active Goals & Checkpoints Timeline */}
      <section className="space-y-4 lg:col-span-7">
        <div className="hud-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-[#38BDF8]" />
              <h3 className="font-display text-base font-semibold text-[#F4F7FB]">
                Metas Ativas ({state.goals.length})
              </h3>
            </div>
            <span className="font-mono text-[11px] text-[#526075]">
              CURVA DESACELERADA 40% / 73% / 100%
            </span>
          </div>

          <div className="space-y-4">
            {state.goals.map((goal) => {
              const ex = EXERCISE_MAP[goal.exerciseId];
              const liveBest = bestMap[goal.exerciseId] ?? goal.baselineE1RM;
              const gainNeeded = Math.max(0.1, goal.targetE1RM - goal.baselineE1RM);
              const pctDone = Math.max(
                0,
                Math.min(
                  100,
                  Math.round(((liveBest - goal.baselineE1RM) / gainNeeded) * 100)
                )
              );
              const feasColor = FEASIBILITY_COLORS[goal.feasibility];

              return (
                <div
                  key={goal.id}
                  className="rounded-[12px] border border-white/[0.08] bg-[#161C28]/65 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-display text-base font-semibold text-[#F4F7FB]">
                          {ex?.name ?? goal.exerciseId}
                        </h4>
                        <span
                          className="rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold"
                          style={{
                            color: feasColor,
                            borderColor: `${feasColor}44`,
                            backgroundColor: `${feasColor}14`,
                          }}
                        >
                          {goal.feasibility}
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-[#94A3B8] tabular-nums">
                        Base: {goal.baselineE1RM.toFixed(1)} kg → Alvo:{" "}
                        <strong className="text-[#F4F7FB]">
                          {goal.targetE1RM.toFixed(1)} kg
                        </strong>{" "}
                        · Prazo: {goal.weeks} sem (+{goal.weeklyPctRequired.toFixed(2)}%/sem)
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void deleteGoal.mutateAsync(goal.id)}
                      aria-label={`Remover meta ${ex?.name ?? goal.exerciseId}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] bg-[#10141D] text-[#526075] hover:border-[#EF4444]/40 hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between font-mono text-[11px] tabular-nums">
                      <span className="text-[#94A3B8]">
                        e1RM ATUAL: <strong className="text-[#F4F7FB]">{liveBest.toFixed(1)} kg</strong>
                      </span>
                      <span className="text-[#38BDF8]">{pctDone}% da meta</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="hud-transition h-full rounded-full bg-[#38BDF8]"
                        style={{ width: `${pctDone}%` }}
                      />
                    </div>
                  </div>

                  {/* 3 Checkpoints */}
                  <div className="mt-3.5 grid grid-cols-3 gap-2.5">
                    {goal.checkpoints.map((cp, idx) => {
                      const reached = liveBest >= cp.targetE1RM;
                      return (
                        <div
                          key={idx}
                          className="rounded-lg border px-3 py-2"
                          style={{
                            borderColor: reached
                              ? "rgba(16, 185, 129, 0.45)"
                              : "rgba(255, 255, 255, 0.07)",
                            backgroundColor: reached
                              ? "rgba(16, 185, 129, 0.09)"
                              : "#10141D",
                          }}
                        >
                          <div className="flex items-center justify-between font-mono text-[10px]">
                            <span className="text-[#94A3B8]">
                              CP {idx + 1} · SEM {cp.week}
                            </span>
                            <span
                              style={{
                                color: reached ? "#10B981" : "#526075",
                              }}
                            >
                              {cp.sharePct}%
                            </span>
                          </div>
                          <p className="font-mono mt-1 text-sm font-semibold text-[#F4F7FB] tabular-nums">
                            {cp.targetE1RM.toFixed(1)} kg
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
