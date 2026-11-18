import { useEffect, useMemo, useState } from "react";
import { Check, Dumbbell, Minus, Plus, Search, Trophy } from "lucide-react";
import {
  EXERCISE_CATALOG,
  EXERCISE_MAP,
  MUSCLE_GROUPS,
  calculateE1RM,
  classifyExerciseRank,
  getBestE1RMByExercise,
  getLastSetForExercise,
  playTacticalSfx,
  useLogSet,
  type LogSetResult,
  type MuscleGroup,
  type ShareCardPayload,
  type SystemState,
} from "../api";
import { RankBadge } from "../components/RankBadge";
import type { SystemToastData } from "../components/SystemNotification";

interface WorkoutPageProps {
  state: SystemState;
  onNotify: (toast: SystemToastData) => void;
}

export function WorkoutPage({ state, onNotify }: WorkoutPageProps) {
  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | "Todos">("Todos");
  const [selectedId, setSelectedId] = useState<string>("bench-press-barbell");
  const [weightKg, setWeightKg] = useState<number>(90);
  const [reps, setReps] = useState<number>(6);
  const [sessionStats, setSessionStats] = useState<{
    xpEarned: number;
    setsLogged: number;
    volumeMoved: number;
    lastResult: LogSetResult | null;
  }>({
    xpEarned: 0,
    setsLogged: 0,
    volumeMoved: 0,
    lastResult: null,
  });

  const logSetMutation = useLogSet();
  const bestMap = useMemo(
    () => getBestE1RMByExercise(state.workouts),
    [state.workouts]
  );

  const selectedExercise = EXERCISE_MAP[selectedId] ?? EXERCISE_CATALOG[0];

  // Auto pre-fill weight & reps from the latest valid session of the selected exercise
  useEffect(() => {
    const lastSet = getLastSetForExercise(state.workouts, selectedId);
    if (lastSet) {
      setWeightKg(lastSet.weightKg);
      setReps(lastSet.reps);
    } else {
      setWeightKg(Math.max(20, Math.round((state.profile.weightKg * 0.5) / 2.5) * 2.5));
      setReps(8);
    }
  }, [selectedId, state.workouts, state.profile.weightKg]);

  const filteredExercises = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EXERCISE_CATALOG.filter((ex) => {
      const matchesGroup =
        muscleFilter === "Todos" || ex.muscleGroup === muscleFilter;
      const matchesQuery =
        q === "" ||
        ex.name.toLowerCase().includes(q) ||
        ex.muscleGroup.toLowerCase().includes(q);
      return matchesGroup && matchesQuery;
    });
  }, [search, muscleFilter]);

  const previewE1RM = calculateE1RM(weightKg, reps);
  const currentBestE1RM = bestMap[selectedExercise.id] ?? 0;
  const currentRank = classifyExerciseRank(
    currentBestE1RM,
    state.profile.weightKg,
    state.profile.sex,
    selectedExercise
  );
  const previewRank = classifyExerciseRank(
    Math.max(currentBestE1RM, previewE1RM),
    state.profile.weightKg,
    state.profile.sex,
    selectedExercise
  );
  const willBeatPR = previewE1RM > currentBestE1RM && currentBestE1RM > 0;

  const handleConfirmSet = async () => {
    if (weightKg <= 0 || reps <= 0) return;
    const result = await logSetMutation.mutateAsync({
      exerciseId: selectedExercise.id,
      weightKg,
      reps,
    });

    if (result.rankUp) {
      playTacticalSfx("rank-up", state.profile.soundEnabled);
    } else if (result.isPR && result.previousBestE1RM > 0) {
      playTacticalSfx("pr-detected", state.profile.soundEnabled);
    } else {
      playTacticalSfx("set-confirm", state.profile.soundEnabled);
    }

    setSessionStats((prev) => ({
      xpEarned: prev.xpEarned + result.xpGained,
      setsLogged: prev.setsLogged + 1,
      volumeMoved: prev.volumeMoved + result.set.volume,
      lastResult: result,
    }));

    const sharePayload: ShareCardPayload | undefined =
      result.rankUp || (result.isPR && result.previousBestE1RM > 0)
        ? {
            title: result.exercise.name,
            subtitle: `${result.exercise.muscleGroup} · ${result.set.weightKg} kg × ${result.set.reps} reps`,
            rank: result.newRank,
            metricLabel: "NOVO RECORDE ESTIMADO (e1RM)",
            metricValue: `${result.set.e1rm.toFixed(1)} kg`,
            deltaText:
              result.previousBestE1RM > 0
                ? `+${(
                    ((result.set.e1rm - result.previousBestE1RM) /
                      result.previousBestE1RM) *
                    100
                  ).toFixed(1)}% vs recorde anterior`
                : `PATAMAR ${result.newRank.label.toUpperCase()}`,
            relativeStrengthText: `Força Relativa: ${result.newRank.relativeStrength.toFixed(2)}× PC`,
            athleteName: state.profile.name,
          }
        : undefined;

    if (result.rankUp) {
      onNotify({
        id: result.set.id,
        tag: "RANK ATUALIZADO",
        tone: "positive",
        message: `${result.exercise.name} · Promovido de ${result.oldRank.label} para ${result.newRank.label} com e1RM de ${result.set.e1rm.toFixed(1)} kg (+${result.xpGained} XP).`,
        sharePayload,
      });
    } else if (result.isPR && result.previousBestE1RM > 0) {
      const pct = (
        ((result.set.e1rm - result.previousBestE1RM) /
          result.previousBestE1RM) *
        100
      ).toFixed(1);
      onNotify({
        id: result.set.id,
        tag: "NOVO RECORDE",
        tone: "positive",
        message: `${result.exercise.name} · e1RM estimado em ${result.set.e1rm.toFixed(1)} kg (+${pct}%). Rank atual: ${result.newRank.label} (+${result.xpGained} XP).`,
        sharePayload,
      });
    } else {
      onNotify({
        id: result.set.id,
        tag: "SÉRIE REGISTRADA",
        tone: "system",
        message: `${result.exercise.name} · ${result.set.weightKg} kg × ${result.set.reps} reps (${result.set.e1rm.toFixed(1)} kg e1RM). +${result.xpGained} XP.`,
      });
    }
  };

  const recentWorkouts = useMemo(
    () => [...state.workouts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    [state.workouts]
  );

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Left: Catalog Search & Selection */}
      <section className="hud-card flex flex-col p-5 lg:col-span-5">
        <div className="mb-3">
          <p className="font-mono text-[11px] tracking-[0.08em] text-[#526075] uppercase">
            CATÁLOGO TÁTICO // {EXERCISE_CATALOG.length} EXERCÍCIOS
          </p>
          <h2 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
            Selecionar Exercício
          </h2>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#526075]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar exercício ou grupamento..."
            className="min-h-[44px] w-full rounded-lg border border-white/[0.1] bg-[#161C28] pr-3 pl-9 text-base text-[#F4F7FB] placeholder-[#526075] focus:border-[#38BDF8] focus:outline-none"
          />
        </div>

        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {(["Todos", ...MUSCLE_GROUPS] as const).map((group) => {
            const active = muscleFilter === group;
            return (
              <button
                key={group}
                type="button"
                onClick={() => setMuscleFilter(group)}
                className={`hud-transition min-h-[34px] shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[11px] ${
                  active
                    ? "border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]"
                    : "border-white/[0.07] bg-[#161C28] text-[#94A3B8] hover:text-[#F4F7FB]"
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>

        <div className="mt-3 max-h-[460px] space-y-1.5 overflow-y-auto pr-1">
          {filteredExercises.map((ex) => {
            const best = bestMap[ex.id] ?? 0;
            const rank = classifyExerciseRank(
              best,
              state.profile.weightKg,
              state.profile.sex,
              ex
            );
            const active = ex.id === selectedExercise.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => setSelectedId(ex.id)}
                className={`hud-transition flex min-h-[52px] w-full items-center justify-between gap-2 rounded-[10px] border px-3 py-2 text-left ${
                  active
                    ? "border-[#38BDF8]/55 bg-[#38BDF8]/10"
                    : "border-white/[0.06] bg-[#161C28]/60 hover:border-white/[0.14]"
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#F4F7FB]">
                    {ex.name}
                  </p>
                  <p className="font-mono text-[11px] text-[#94A3B8]">
                    {ex.muscleGroup} · {ex.equipment}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  {best > 0 ? (
                    <>
                      <p
                        className="font-mono text-xs font-semibold tabular-nums"
                        style={{ color: rank.color }}
                      >
                        {rank.label}
                      </p>
                      <p className="font-mono text-[11px] text-[#526075] tabular-nums">
                        {best.toFixed(1)} kg
                      </p>
                    </>
                  ) : (
                    <span className="font-mono text-[11px] text-[#526075]">
                      Sem registro
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Right: Gym-Floor Logger & Micro-Progression */}
      <section className="space-y-5 lg:col-span-7">
        <div className="hud-card-system p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <span className="font-mono text-[11px] tracking-[0.08em] text-[#38BDF8] uppercase">
                GYM-FLOOR LOGGER // {selectedExercise.muscleGroup}
              </span>
              <h2 className="font-display mt-0.5 text-xl font-bold text-[#F4F7FB]">
                {selectedExercise.name}
              </h2>
              <p className="mt-0.5 font-mono text-xs text-[#94A3B8] tabular-nums">
                Melhor e1RM histórico:{" "}
                <strong className="text-[#F4F7FB]">
                  {currentBestE1RM > 0 ? `${currentBestE1RM.toFixed(1)} kg` : "—"}
                </strong>
              </p>
            </div>

            <div className="min-w-[215px]">
              <RankBadge
                rank={previewRank}
                size="md"
                showProgress
                justPromoted={sessionStats.lastResult?.rankUp}
              />
            </div>
          </div>

          {/* Tactile Weight & Reps Controls (>= 44x44px hit targets) */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[10px] border border-white/[0.08] bg-[#161C28] p-4">
              <label
                htmlFor="logger-weight"
                className="font-mono text-[11px] tracking-[0.08em] text-[#94A3B8] uppercase"
              >
                CARGA (KG)
              </label>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWeightKg((w) => Math.max(2.5, Math.round((w - 2.5) * 10) / 10))}
                  aria-label="Reduzir 2.5 kg"
                  className="hud-transition flex h-12 w-14 shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#10141D] font-mono text-xs font-semibold text-[#F4F7FB] hover:border-[#38BDF8]/50"
                >
                  <Minus className="mr-0.5 h-3.5 w-3.5" />
                  2.5
                </button>
                <input
                  id="logger-weight"
                  type="number"
                  step="0.5"
                  min="1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Math.max(0, Number(e.target.value)))}
                  className="h-12 w-full min-w-0 rounded-lg border border-white/[0.12] bg-[#080A0F] px-3 text-center font-mono text-lg font-bold text-[#F4F7FB] tabular-nums focus:border-[#38BDF8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setWeightKg((w) => Math.round((w + 2.5) * 10) / 10)}
                  aria-label="Adicionar 2.5 kg"
                  className="hud-transition flex h-12 w-14 shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#10141D] font-mono text-xs font-semibold text-[#F4F7FB] hover:border-[#38BDF8]/50"
                >
                  <Plus className="mr-0.5 h-3.5 w-3.5" />
                  2.5
                </button>
              </div>
            </div>

            <div className="rounded-[10px] border border-white/[0.08] bg-[#161C28] p-4">
              <label
                htmlFor="logger-reps"
                className="font-mono text-[11px] tracking-[0.08em] text-[#94A3B8] uppercase"
              >
                REPETIÇÕES
              </label>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReps((r) => Math.max(1, r - 1))}
                  aria-label="Reduzir 1 repetição"
                  className="hud-transition flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#10141D] text-[#F4F7FB] hover:border-[#38BDF8]/50"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="logger-reps"
                  type="number"
                  step="1"
                  min="1"
                  max="30"
                  value={reps}
                  onChange={(e) => setReps(Math.max(1, Math.round(Number(e.target.value))))}
                  className="h-12 w-full min-w-0 rounded-lg border border-white/[0.12] bg-[#080A0F] px-3 text-center font-mono text-lg font-bold text-[#F4F7FB] tabular-nums focus:border-[#38BDF8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setReps((r) => Math.min(30, r + 1))}
                  aria-label="Adicionar 1 repetição"
                  className="hud-transition flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-white/[0.12] bg-[#10141D] text-[#F4F7FB] hover:border-[#38BDF8]/50"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Live e1RM Preview & Submit */}
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-[10px] border border-white/[0.07] bg-[#080A0F] p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div>
                <p className="font-mono text-[10px] text-[#526075] uppercase">
                  e1RM DA SÉRIE (LIVE)
                </p>
                <p className="font-mono text-2xl font-bold text-[#F4F7FB] tabular-nums">
                  {previewE1RM.toFixed(1)}{" "}
                  <span className="text-sm font-normal text-[#94A3B8]">kg</span>
                </p>
              </div>

              {willBeatPR && (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[#10B981]/40 bg-[#10B981]/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#10B981]">
                  <Trophy className="h-3.5 w-3.5" />
                  PR PROJETADO
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleConfirmSet()}
              disabled={logSetMutation.isPending}
              className="hud-transition inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-[#38BDF8]/50 bg-[#38BDF8]/20 px-6 py-2.5 font-display text-sm font-semibold text-[#F4F7FB] hover:bg-[#38BDF8]/30 disabled:opacity-50"
            >
              <Check className="h-4 w-4 text-[#00D4FF]" />
              Confirmar Série
            </button>
          </div>
        </div>

        {/* Post-Set Micro-Progression Telemetry */}
        <div className="hud-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[11px] tracking-[0.08em] text-[#526075] uppercase">
                TELEMETRIA DA SESSÃO ATUAL
              </p>
              <h3 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
                Micro-Progressão Pós-Treino
              </h3>
            </div>
            <span className="font-mono text-xs text-[#38BDF8] tabular-nums">
              +{sessionStats.xpEarned} XP na sessão
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-3">
            <div className="rounded-[10px] border border-white/[0.07] bg-[#161C28] p-3">
              <p className="font-mono text-[10px] text-[#526075] uppercase">
                SÉRIES HOJE
              </p>
              <p className="font-mono mt-1 text-lg font-bold text-[#F4F7FB] tabular-nums">
                {sessionStats.setsLogged}
              </p>
            </div>
            <div className="rounded-[10px] border border-white/[0.07] bg-[#161C28] p-3">
              <p className="font-mono text-[10px] text-[#526075] uppercase">
                VOLUME MOVIDO
              </p>
              <p className="font-mono mt-1 text-lg font-bold text-[#F4F7FB] tabular-nums">
                {sessionStats.volumeMoved.toLocaleString("pt-BR")} kg
              </p>
            </div>
            <div className="rounded-[10px] border border-white/[0.07] bg-[#161C28] p-3">
              <p className="font-mono text-[10px] text-[#526075] uppercase">
                RANK DO EXERCÍCIO
              </p>
              <p
                className="font-mono mt-1 text-sm font-bold tabular-nums"
                style={{ color: currentRank.color }}
              >
                {currentRank.label} ({currentRank.progressPct}%)
              </p>
            </div>
          </div>
        </div>

        {/* Recent Workout History */}
        <div className="hud-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <Dumbbell className="h-4 w-4 text-[#38BDF8]" />
            <h3 className="font-display text-base font-semibold text-[#F4F7FB]">
              Histórico Recente de Sessões
            </h3>
          </div>

          <div className="space-y-2.5">
            {recentWorkouts.map((session) => {
              const sessionVolume = session.sets.reduce((a, s) => a + s.volume, 0);
              return (
                <div
                  key={session.id}
                  className="rounded-[10px] border border-white/[0.07] bg-[#161C28]/60 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-mono text-[11px] text-[#38BDF8] tabular-nums">
                        {session.date}
                      </p>
                      <p className="text-sm font-medium text-[#F4F7FB]">
                        {session.label}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                      {session.sets.length} séries ·{" "}
                      {sessionVolume.toLocaleString("pt-BR")} kg vol
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {session.sets.slice(-5).map((set) => (
                      <span
                        key={set.id}
                        className="rounded-md border border-white/[0.07] bg-[#10141D] px-2 py-0.5 font-mono text-[11px] text-[#94A3B8] tabular-nums"
                      >
                        {EXERCISE_MAP[set.exerciseId]?.name.split(" ").slice(0, 2).join(" ")}:{" "}
                        <strong className="text-[#F4F7FB]">
                          {set.weightKg}×{set.reps}
                        </strong>
                      </span>
                    ))}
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
