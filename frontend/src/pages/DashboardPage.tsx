import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, CheckCircle2, Share2, Terminal } from "lucide-react";
import {
  EXERCISE_MAP,
  calculateAttributeRadar,
  calculateNutritionPlan,
  calculateOverallAthleteRank,
  calculateTotalXpAndLevel,
  classifyExerciseRank,
  detectSystemAlerts,
  getBestE1RMByExercise,
  getWeeklyMuscleVolume,
  type ShareCardPayload,
  type SystemAlert,
  type SystemState,
} from "../api";
import { MuscleWireframe } from "../components/MuscleWireframe";
import { RankBadge } from "../components/RankBadge";

interface DashboardPageProps {
  state: SystemState;
  onOpenShare: (payload: ShareCardPayload) => void;
  onNavigate: (tab: "dashboard" | "workout" | "goals" | "checkin" | "profile") => void;
}

const ALERT_TONE: Record<
  SystemAlert["severity"],
  { border: string; badge: string }
> = {
  warning: {
    border: "rgba(245, 158, 11, 0.4)",
    badge: "#F59E0B",
  },
  positive: {
    border: "rgba(16, 185, 129, 0.4)",
    badge: "#10B981",
  },
  critical: {
    border: "rgba(239, 68, 68, 0.45)",
    badge: "#EF4444",
  },
  system: {
    border: "rgba(56, 189, 248, 0.35)",
    badge: "#38BDF8",
  },
};

export function DashboardPage({
  state,
  onOpenShare,
  onNavigate,
}: DashboardPageProps) {
  const nutrition = useMemo(
    () => calculateNutritionPlan(state.profile),
    [state.profile]
  );
  const overallRank = useMemo(
    () => calculateOverallAthleteRank(state.workouts, state.profile),
    [state.workouts, state.profile]
  );
  const xpInfo = useMemo(() => calculateTotalXpAndLevel(state), [state]);
  const radarData = useMemo(
    () => calculateAttributeRadar(state, nutrition),
    [state, nutrition]
  );
  const weeklyVolume = useMemo(
    () => getWeeklyMuscleVolume(state.workouts, 7),
    [state.workouts]
  );
  const alerts = useMemo(
    () => detectSystemAlerts(state, nutrition),
    [state, nutrition]
  );

  const rankedExercises = useMemo(() => {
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
            state.profile.weightKg,
            state.profile.sex,
            exercise
          ),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => b.rank.normalizedScore - a.rank.normalizedScore);
  }, [state.workouts, state.profile]);

  const [selectedChartExerciseId, setSelectedChartExerciseId] =
    useState<string>("bench-press-barbell");

  const activeChartExerciseId = rankedExercises.some(
    (r) => r.exercise.id === selectedChartExerciseId
  )
    ? selectedChartExerciseId
    : rankedExercises[0]?.exercise.id ?? "bench-press-barbell";

  const chartSeries = useMemo(() => {
    const chronological = [...state.workouts].sort((a, b) =>
      a.date.localeCompare(b.date)
    );
    const points: Array<{ date: string; e1rm: number }> = [];
    for (const session of chronological) {
      const matching = session.sets.filter(
        (s) => s.exerciseId === activeChartExerciseId
      );
      if (matching.length === 0) continue;
      const bestSessionE1RM = Math.max(...matching.map((s) => s.e1rm));
      points.push({
        date: session.date.slice(5),
        e1rm: bestSessionE1RM,
      });
    }
    return points;
  }, [state.workouts, activeChartExerciseId]);

  const handleShareOverall = () => {
    onOpenShare({
      title: `Nível ${xpInfo.level} // Status Geral`,
      subtitle: `${rankedExercises.length} exercícios classificados · ${state.profile.weightKg.toFixed(1)} kg`,
      rank: overallRank,
      metricLabel: "ÍNDICE DE FORÇA GLOBAL",
      metricValue: `${overallRank.normalizedScore}/100`,
      deltaText: `${xpInfo.totalXp.toLocaleString("pt-BR")} XP ACUMULADO`,
      relativeStrengthText: `Força Relativa Média: ${overallRank.relativeStrength.toFixed(2)}× PC`,
      athleteName: state.profile.name,
    });
  };

  return (
    <div className="space-y-5">
      {/* Athlete Status Header */}
      <section className="hud-card p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md border border-[#38BDF8]/35 bg-[#38BDF8]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-[0.08em] text-[#38BDF8] uppercase">
                NÍVEL {xpInfo.level}
              </span>
              <span className="font-mono text-xs text-[#94A3B8] tabular-nums">
                ATLETA: <strong className="text-[#F4F7FB]">{state.profile.name}</strong>
              </span>
              <span className="font-mono text-xs text-[#526075] tabular-nums">
                · {state.profile.weightKg.toFixed(1)} kg ·{" "}
                {state.profile.goal === "bulking"
                  ? "BULKING"
                  : state.profile.goal === "cutting"
                    ? "CUTTING"
                    : "MANUTENÇÃO"}
              </span>
            </div>

            <div className="max-w-xl">
              <div className="mb-1 flex items-center justify-between font-mono text-[11px] tabular-nums">
                <span className="text-[#94A3B8]">
                  EXPERIÊNCIA DO SISTEMA ·{" "}
                  <span className="text-[#F4F7FB]">
                    {xpInfo.totalXp.toLocaleString("pt-BR")} XP
                  </span>
                </span>
                <span className="text-[#38BDF8]">
                  PRÓX. NÍVEL: {xpInfo.nextLevelXp.toLocaleString("pt-BR")} XP
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="hud-transition h-full rounded-full bg-[#38BDF8]"
                  style={{ width: `${xpInfo.levelProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="min-w-[230px]">
              <RankBadge rank={overallRank} size="md" showProgress />
            </div>

            <div className="flex items-stretch gap-2.5">
              <div className="flex flex-col justify-center rounded-[10px] border border-white/[0.07] bg-[#161C28] px-3.5 py-2">
                <span className="font-mono text-[10px] text-[#526075] uppercase">
                  ALVO CALÓRICO
                </span>
                <span className="font-mono text-base font-semibold text-[#F4F7FB] tabular-nums">
                  {nutrition.targetCalories.toLocaleString("pt-BR")}{" "}
                  <span className="text-xs text-[#94A3B8]">kcal</span>
                </span>
              </div>

              <button
                type="button"
                onClick={handleShareOverall}
                className="hud-transition inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-[#38BDF8]/35 bg-[#38BDF8]/12 px-3.5 py-2 font-display text-xs font-semibold text-[#F4F7FB] hover:bg-[#38BDF8]/22"
              >
                <Share2 className="h-4 w-4 text-[#38BDF8]" />
                <span>Status 9:16</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Tactical System Alerts */}
      <section className="hud-card p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[#38BDF8]" />
            <h2 className="font-display text-sm font-semibold tracking-tight text-[#F4F7FB]">
              Logs Táticos do Sistema
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("checkin")}
            className="font-mono text-[11px] text-[#38BDF8] hover:underline"
          >
            Ir para Check-in →
          </button>
        </div>

        <div className="grid gap-2.5 md:grid-cols-3">
          {alerts.map((alert) => {
            const tone = ALERT_TONE[alert.severity];
            return (
              <div
                key={alert.id}
                className="rounded-[10px] border bg-[#161C28]/70 p-3.5"
                style={{ borderColor: tone.border }}
              >
                <div className="flex items-center gap-2">
                  {alert.severity === "warning" ? (
                    <AlertTriangle
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: tone.badge }}
                    />
                  ) : (
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0"
                      style={{ color: tone.badge }}
                    />
                  )}
                  <span
                    className="font-mono text-[10px] font-semibold tracking-[0.08em] uppercase"
                    style={{ color: tone.badge }}
                  >
                    {alert.tag}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#F4F7FB]">
                  {alert.message}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Attribute Radar + Interactive Muscle Wireframe */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="hud-card flex min-w-0 flex-col justify-between p-5 lg:col-span-5">
          <div>
            <p className="font-mono text-[11px] tracking-[0.08em] text-[#526075] uppercase">
              RADAR DE PERFORMANCE // 5 VETORES
            </p>
            <h3 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
              Atributos Biométricos
            </h3>
          </div>

          <div className="my-2 h-[260px] w-full min-w-0">
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis
                  dataKey="code"
                  tick={{
                    fill: "#94A3B8",
                    fontSize: 11,
                    fontFamily: "JetBrains Mono, monospace",
                  }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={false}
                  axisLine={false}
                />
                <Radar
                  name="Atributos"
                  dataKey="value"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  fill="#38BDF8"
                  fillOpacity={0.18}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#161C28",
                    border: "1px solid rgba(255,255,255,0.14)",
                    borderRadius: "8px",
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: "12px",
                    color: "#F4F7FB",
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-5 gap-1.5 rounded-[10px] border border-white/[0.07] bg-[#161C28] p-2.5 text-center">
            {radarData.map((pt) => (
              <div key={pt.code}>
                <p className="font-mono text-[10px] text-[#526075]">{pt.code}</p>
                <p className="font-mono text-sm font-semibold text-[#F4F7FB] tabular-nums">
                  {pt.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <MuscleWireframe weeklyVolume={weeklyVolume} />
        </div>
      </section>

      {/* e1RM Historical Chart + Top Ranks Matrix */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="hud-card min-w-0 p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] tracking-[0.08em] text-[#526075] uppercase">
                CURVA HISTÓRICA DE FORÇA ESTIMADA
              </p>
              <h3 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
                Progressão de e1RM (kg)
              </h3>
            </div>

            <select
              value={activeChartExerciseId}
              onChange={(e) => setSelectedChartExerciseId(e.target.value)}
              aria-label="Selecionar exercício para curva de e1RM"
              className="min-h-[40px] rounded-lg border border-white/[0.12] bg-[#161C28] px-3 py-1.5 font-sans text-sm text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
            >
              {rankedExercises.map((item) => (
                <option key={item.exercise.id} value={item.exercise.id}>
                  {item.exercise.name}
                </option>
              ))}
            </select>
          </div>

          <div className="h-[250px] w-full min-w-0">
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart
                data={chartSeries}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="e1rmGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="rgba(255, 255, 255, 0.04)"
                />
                <XAxis
                  dataKey="date"
                  tick={{
                    fill: "#526075",
                    fontSize: 11,
                    fontFamily: "JetBrains Mono, monospace",
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={["dataMin - 5", "dataMax + 5"]}
                  tick={{
                    fill: "#526075",
                    fontSize: 11,
                    fontFamily: "JetBrains Mono, monospace",
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#161C28",
                    border: "1px solid rgba(255,255,255,0.14)",
                    borderRadius: "8px",
                    fontFamily: "JetBrains Mono, monospace",
                    fontSize: "12px",
                    color: "#F4F7FB",
                  }}
                  formatter={(value) => [
                    `${Number(value ?? 0).toFixed(1)} kg`,
                    "e1RM",
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="e1rm"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#e1rmGradient)"
                  dot={{ r: 3, fill: "#38BDF8", strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: "#00D4FF", stroke: "#080A0F", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="hud-card min-w-0 p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="font-mono text-[11px] tracking-[0.08em] text-[#526075] uppercase">
                CLASSIFICAÇÃO POR EXERCÍCIO
              </p>
              <h3 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
                Top Ranks Ativos
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("workout")}
              className="font-mono text-[11px] text-[#38BDF8] hover:underline"
            >
              Registrar série →
            </button>
          </div>

          <div className="space-y-2.5">
            {rankedExercises.slice(0, 5).map(({ exercise, e1rm, rank }) => (
              <div
                key={exercise.id}
                className="flex items-center justify-between gap-3 rounded-[10px] border border-white/[0.07] bg-[#161C28]/60 px-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={`/ranks/${rank.tier}.svg`}
                    alt={rank.label}
                    className="h-9 w-9 shrink-0 object-contain"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#F4F7FB]">
                      {exercise.name}
                    </p>
                    <p className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                      <span style={{ color: rank.color }}>{rank.label}</span> ·{" "}
                      {e1rm.toFixed(1)} kg · {rank.relativeStrength.toFixed(2)}× PC
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenShare({
                      title: exercise.name,
                      subtitle: `${exercise.muscleGroup} · ${exercise.equipment}`,
                      rank,
                      metricLabel: "FORÇA MÁXIMA ESTIMADA (e1RM)",
                      metricValue: `${e1rm.toFixed(1)} kg`,
                      deltaText: `CLASSIFICAÇÃO: ${rank.label.toUpperCase()}`,
                      relativeStrengthText: `Força Relativa: ${rank.relativeStrength.toFixed(2)}× Peso Corporal`,
                      athleteName: state.profile.name,
                    })
                  }
                  aria-label={`Exportar card 9:16 de ${exercise.name}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#10141D] text-[#94A3B8] hover:border-[#38BDF8]/40 hover:text-[#38BDF8]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
