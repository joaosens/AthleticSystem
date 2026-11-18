import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { RotateCcw, Save, Share2 } from "lucide-react";
import {
  EXERCISE_MAP,
  calculateNutritionPlan,
  classifyExerciseRank,
  getBestE1RMByExercise,
  playTacticalSfx,
  useResetDemo,
  useUpdateProfile,
  type ActivityFactor,
  type AthleteProfile,
  type BiologicalSex,
  type NutritionGoal,
  type ShareCardPayload,
  type SystemState,
} from "../api";
import type { SystemToastData } from "../components/SystemNotification";

interface ProfilePageProps {
  state: SystemState;
  onNotify: (toast: SystemToastData) => void;
  onOpenShare: (payload: ShareCardPayload) => void;
}

interface ProfileFormValues {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  sex: BiologicalSex;
  activityFactor: ActivityFactor;
  goal: NutritionGoal;
  targetSessionsPerWeek: number;
}

export function ProfilePage({
  state,
  onNotify,
  onOpenShare,
}: ProfilePageProps) {
  const updateProfile = useUpdateProfile();
  const resetDemo = useResetDemo();

  const { register, watch, handleSubmit } = useForm<ProfileFormValues>({
    defaultValues: {
      name: state.profile.name,
      age: state.profile.age,
      heightCm: state.profile.heightCm,
      weightKg: state.profile.weightKg,
      sex: state.profile.sex,
      activityFactor: state.profile.activityFactor,
      goal: state.profile.goal,
      targetSessionsPerWeek: state.profile.targetSessionsPerWeek,
    },
  });

  const liveValues = watch();
  const liveProfile: AthleteProfile = {
    ...state.profile,
    ...liveValues,
    age: Number(liveValues.age) || state.profile.age,
    heightCm: Number(liveValues.heightCm) || state.profile.heightCm,
    weightKg: Number(liveValues.weightKg) || state.profile.weightKg,
    activityFactor: Number(liveValues.activityFactor) as ActivityFactor,
    targetSessionsPerWeek:
      Number(liveValues.targetSessionsPerWeek) ||
      state.profile.targetSessionsPerWeek,
  };

  const liveNutrition = useMemo(
    () => calculateNutritionPlan(liveProfile),
    [liveProfile]
  );

  const rankedMatrix = useMemo(() => {
    const bestMap = getBestE1RMByExercise(state.workouts);
    return Object.entries(bestMap)
      .map(([exerciseId, e1rm]) => {
        const exercise = EXERCISE_MAP[exerciseId];
        if (!exercise) return null;
        return {
          exercise,
          e1rm,
          rank: classifyExerciseRank(
            e1rm,
            liveProfile.weightKg,
            liveProfile.sex,
            exercise
          ),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.rank.normalizedScore - a.rank.normalizedScore);
  }, [state.workouts, liveProfile.weightKg, liveProfile.sex]);

  const onSubmit = async (values: ProfileFormValues) => {
    await updateProfile.mutateAsync({
      name: values.name,
      age: Number(values.age),
      heightCm: Number(values.heightCm),
      weightKg: Number(values.weightKg),
      sex: values.sex,
      activityFactor: Number(values.activityFactor) as ActivityFactor,
      goal: values.goal,
      targetSessionsPerWeek: Number(values.targetSessionsPerWeek),
    });

    playTacticalSfx("checkin-complete", state.profile.soundEnabled);
    onNotify({
      id: `profile-${Date.now()}`,
      tag: "PERFIL BIOMÉTRICO ATUALIZADO",
      tone: "system",
      message: `Metabolismo recalculado: TDEE ${liveNutrition.tdee} kcal · Alvo diário ${liveNutrition.targetCalories} kcal.`,
    });
  };

  const handleReset = async () => {
    await resetDemo.mutateAsync();
    onNotify({
      id: `reset-${Date.now()}`,
      tag: "AMBIENTE RESTAURADO",
      tone: "system",
      message: "Histórico demonstrativo de 6 semanas e metas restaurados com sucesso.",
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Biometric Profile Form */}
        <section className="hud-card p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-[11px] tracking-[0.08em] text-[#526075] uppercase">
                ATHLETE PROFILE & NUTRITION ENGINE
              </p>
              <h2 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
                Dados Biométricos & Objetivo
              </h2>
            </div>

            <button
              type="button"
              onClick={() => void handleReset()}
              className="hud-transition inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#161C28] px-3 py-1.5 font-mono text-[11px] text-[#94A3B8] hover:border-white/[0.2] hover:text-[#F4F7FB]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar Demo
            </button>
          </div>

          <form
            onSubmit={(e) => void handleSubmit(onSubmit)(e)}
            className="grid gap-3.5 sm:grid-cols-2"
          >
            <div className="sm:col-span-2">
              <label
                htmlFor="prof-name"
                className="font-mono text-[11px] text-[#94A3B8] uppercase"
              >
                NOME DO ATLETA
              </label>
              <input
                id="prof-name"
                type="text"
                {...register("name", { required: true })}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 text-base text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prof-weight"
                className="font-mono text-[11px] text-[#94A3B8] uppercase"
              >
                PESO CORPORAL (KG)
              </label>
              <input
                id="prof-weight"
                type="number"
                step="0.1"
                {...register("weightKg", { valueAsNumber: true, min: 30 })}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 font-mono text-base text-[#F4F7FB] tabular-nums focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prof-height"
                className="font-mono text-[11px] text-[#94A3B8] uppercase"
              >
                ALTURA (CM)
              </label>
              <input
                id="prof-height"
                type="number"
                {...register("heightCm", { valueAsNumber: true, min: 120 })}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 font-mono text-base text-[#F4F7FB] tabular-nums focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prof-age"
                className="font-mono text-[11px] text-[#94A3B8] uppercase"
              >
                IDADE
              </label>
              <input
                id="prof-age"
                type="number"
                {...register("age", { valueAsNumber: true, min: 14, max: 95 })}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 font-mono text-base text-[#F4F7FB] tabular-nums focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="prof-sex"
                className="font-mono text-[11px] text-[#94A3B8] uppercase"
              >
                SEXO METABÓLICO
              </label>
              <select
                id="prof-sex"
                {...register("sex")}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 text-base text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
              >
                <option value="male">Masculino</option>
                <option value="female">Feminino</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="prof-activity"
                className="font-mono text-[11px] text-[#94A3B8] uppercase"
              >
                ATIVIDADE SEMANAL
              </label>
              <select
                id="prof-activity"
                {...register("activityFactor", { valueAsNumber: true })}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 text-base text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
              >
                <option value={1.35}>Leve (1–2 treinos/sem)</option>
                <option value={1.55}>Moderada (3–4 treinos/sem)</option>
                <option value={1.725}>Alta (5–6 treinos/sem)</option>
                <option value={1.9}>Atleta (6–7 sessões intensas)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="prof-goal"
                className="font-mono text-[11px] text-[#94A3B8] uppercase"
              >
                OBJETIVO FÍSICO
              </label>
              <select
                id="prof-goal"
                {...register("goal")}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 text-base text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
              >
                <option value="cutting">Cutting (-450 kcal)</option>
                <option value="maintenance">Manutenção (TDEE)</option>
                <option value="bulking">Bulking (+300 kcal)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={updateProfile.isPending}
                className="hud-transition mt-1 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-[#38BDF8]/45 bg-[#38BDF8]/20 px-4 py-2.5 font-display text-sm font-semibold text-[#F4F7FB] hover:bg-[#38BDF8]/30"
              >
                <Save className="h-4 w-4 text-[#00D4FF]" />
                Salvar Parâmetros Biométricos
              </button>
            </div>
          </form>
        </section>

        {/* Live Nutrition Engine Output */}
        <section className="hud-card-system flex flex-col justify-between p-5 lg:col-span-5">
          <div>
            <p className="font-mono text-[11px] tracking-[0.08em] text-[#38BDF8] uppercase">
              OUTPUT DETERMINÍSTICO // MIFFLIN-ST JEOR
            </p>
            <h3 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
              Prescrição Metabólica
            </h3>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-[10px] border border-white/[0.08] bg-[#161C28] p-3.5">
                <span className="font-mono text-[10px] text-[#526075] uppercase">
                  BMR (BASAL)
                </span>
                <p className="font-mono mt-1 text-xl font-bold text-[#F4F7FB] tabular-nums">
                  {liveNutrition.bmr.toLocaleString("pt-BR")}
                  <span className="ml-1 text-xs font-normal text-[#94A3B8]">
                    kcal
                  </span>
                </p>
              </div>
              <div className="rounded-[10px] border border-white/[0.08] bg-[#161C28] p-3.5">
                <span className="font-mono text-[10px] text-[#526075] uppercase">
                  TDEE ESTIMADO
                </span>
                <p className="font-mono mt-1 text-xl font-bold text-[#F4F7FB] tabular-nums">
                  {liveNutrition.tdee.toLocaleString("pt-BR")}
                  <span className="ml-1 text-xs font-normal text-[#94A3B8]">
                    kcal
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-[10px] border border-[#38BDF8]/35 bg-[#080A0F] p-4">
              <span className="font-mono text-[10px] text-[#38BDF8] uppercase">
                META CALÓRICA ATIVA
              </span>
              <p className="font-mono mt-1 text-3xl font-bold text-[#F4F7FB] tabular-nums">
                {liveNutrition.targetCalories.toLocaleString("pt-BR")}{" "}
                <span className="text-sm font-normal text-[#94A3B8]">
                  kcal/dia
                </span>
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-[10px] border border-white/[0.07] bg-[#161C28] p-3 text-center">
              <p className="font-mono text-[10px] text-[#94A3B8]">PROTEÍNA</p>
              <p className="font-mono mt-1 text-lg font-bold text-[#F4F7FB] tabular-nums">
                {liveNutrition.proteinGrams}g
              </p>
              <p className="font-mono text-[10px] text-[#526075] tabular-nums">
                {liveNutrition.proteinGrams * 4} kcal
              </p>
            </div>
            <div className="rounded-[10px] border border-white/[0.07] bg-[#161C28] p-3 text-center">
              <p className="font-mono text-[10px] text-[#94A3B8]">CARBOIDRATOS</p>
              <p className="font-mono mt-1 text-lg font-bold text-[#F4F7FB] tabular-nums">
                {liveNutrition.carbGrams}g
              </p>
              <p className="font-mono text-[10px] text-[#526075] tabular-nums">
                {liveNutrition.carbGrams * 4} kcal
              </p>
            </div>
            <div className="rounded-[10px] border border-white/[0.07] bg-[#161C28] p-3 text-center">
              <p className="font-mono text-[10px] text-[#94A3B8]">GORDURAS</p>
              <p className="font-mono mt-1 text-lg font-bold text-[#F4F7FB] tabular-nums">
                {liveNutrition.fatGrams}g
              </p>
              <p className="font-mono text-[10px] text-[#526075] tabular-nums">
                {liveNutrition.fatGrams * 9} kcal
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Complete Rank Matrix Table */}
      <section className="hud-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="font-mono text-[11px] tracking-[0.08em] text-[#526075] uppercase">
              MATRIZ COMPLETA DE CLASSIFICAÇÃO
            </p>
            <h3 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
              Ranks por Exercício ({rankedMatrix.length} registrados)
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b border-white/[0.07] font-mono text-[11px] text-[#526075] uppercase">
                <th className="pb-2.5">Exercício</th>
                <th className="pb-2.5">e1RM</th>
                <th className="pb-2.5">Força Relativa</th>
                <th className="pb-2.5">Rank Atual</th>
                <th className="pb-2.5">Próximo Patamar</th>
                <th className="pb-2.5 text-right">Card</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-sm">
              {rankedMatrix.map(({ exercise, e1rm, rank }) => (
                <tr key={exercise.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-3">
                    <p className="font-medium text-[#F4F7FB]">{exercise.name}</p>
                    <p className="font-mono text-[11px] text-[#526075]">
                      {exercise.muscleGroup}
                    </p>
                  </td>
                  <td className="py-3 pr-3 font-mono text-[#F4F7FB] tabular-nums">
                    {e1rm.toFixed(1)} kg
                  </td>
                  <td className="py-3 pr-3 font-mono text-[#94A3B8] tabular-nums">
                    {rank.relativeStrength.toFixed(2)}× PC
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2">
                      <img
                        src={`/ranks/${rank.tier}.svg`}
                        alt={rank.label}
                        className="h-6 w-6 object-contain"
                      />
                      <span
                        className="font-mono text-xs font-semibold"
                        style={{ color: rank.color }}
                      >
                        {rank.label}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <div className="w-36">
                      <div className="mb-1 flex justify-between font-mono text-[10px] text-[#94A3B8] tabular-nums">
                        <span>{rank.progressPct}%</span>
                        <span>{rank.nextMilestoneLabel}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${rank.progressPct}%`,
                            backgroundColor: rank.color,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenShare({
                          title: exercise.name,
                          subtitle: `${exercise.muscleGroup} · ${exercise.equipment}`,
                          rank,
                          metricLabel: "FORÇA MÁXIMA ESTIMADA (e1RM)",
                          metricValue: `${e1rm.toFixed(1)} kg`,
                          deltaText: `PATAMAR: ${rank.label.toUpperCase()}`,
                          relativeStrengthText: `Força Relativa: ${rank.relativeStrength.toFixed(2)}× Peso Corporal`,
                          athleteName: liveProfile.name,
                        })
                      }
                      aria-label={`Gerar card de ${exercise.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#161C28] text-[#94A3B8] hover:border-[#38BDF8]/40 hover:text-[#38BDF8]"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
