import { useMemo } from "react";
import { useForm } from "react-hook-form";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ClipboardCheck, Terminal } from "lucide-react";
import {
  calculateNutritionPlan,
  playTacticalSfx,
  useSubmitCheckin,
  type SystemState,
} from "../api";
import type { SystemToastData } from "../components/SystemNotification";

interface CheckinPageProps {
  state: SystemState;
  onNotify: (toast: SystemToastData) => void;
}

interface CheckinFormValues {
  weightKg: number;
  avgDailyCalories: number;
  sessionsCompleted: number;
  recoveryScore: 1 | 2 | 3 | 4 | 5;
}

export function CheckinPage({ state, onNotify }: CheckinPageProps) {
  const nutrition = useMemo(
    () => calculateNutritionPlan(state.profile),
    [state.profile]
  );
  const submitCheckin = useSubmitCheckin();

  const { register, watch, setValue, handleSubmit } =
    useForm<CheckinFormValues>({
      defaultValues: {
        weightKg: state.profile.weightKg,
        avgDailyCalories: nutrition.targetCalories,
        sessionsCompleted: state.profile.targetSessionsPerWeek,
        recoveryScore: 4,
      },
    });

  const recovery = watch("recoveryScore");

  const sortedCheckins = useMemo(
    () => [...state.checkins].sort((a, b) => a.date.localeCompare(b.date)),
    [state.checkins]
  );

  const latestCheckin = sortedCheckins[sortedCheckins.length - 1];

  const weightChartData = useMemo(
    () =>
      sortedCheckins.map((c) => ({
        date: c.date.slice(5),
        weightKg: c.weightKg,
      })),
    [sortedCheckins]
  );

  const onSubmit = async (values: CheckinFormValues) => {
    const checkin = await submitCheckin.mutateAsync({
      weightKg: Number(values.weightKg),
      avgDailyCalories: Number(values.avgDailyCalories),
      sessionsCompleted: Number(values.sessionsCompleted),
      recoveryScore: values.recoveryScore,
    });

    playTacticalSfx("checkin-complete", state.profile.soundEnabled);
    onNotify({
      id: checkin.id,
      tag: "REAVALIAÇÃO SEMANAL",
      tone: checkin.suggestedCalorieDelta !== 0 ? "warning" : "positive",
      message: `Peso atualizado para ${checkin.weightKg.toFixed(1)} kg · +60 XP. Veredito tático gerado.`,
    });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* 60-second Tactical Briefing Form */}
      <section className="hud-card p-5 lg:col-span-5">
        <div className="mb-4">
          <p className="font-mono text-[11px] tracking-[0.08em] text-[#38BDF8] uppercase">
            BRIEFING TÁTICO // 60 SEGUNDOS
          </p>
          <h2 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
            Check-in Semanal
          </h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Alvo metabólico ativo:{" "}
            <span className="font-mono font-semibold text-[#F4F7FB] tabular-nums">
              {nutrition.targetCalories.toLocaleString("pt-BR")} kcal/dia
            </span>
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="checkin-weight"
                className="font-mono text-[11px] text-[#94A3B8] uppercase"
              >
                PESO ATUAL (KG)
              </label>
              <input
                id="checkin-weight"
                type="number"
                step="0.1"
                {...register("weightKg", { valueAsNumber: true, min: 30 })}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 font-mono text-base font-semibold text-[#F4F7FB] tabular-nums focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="checkin-calories"
                className="font-mono text-[11px] text-[#94A3B8] uppercase"
              >
                MÉDIA CALÓRICA
              </label>
              <input
                id="checkin-calories"
                type="number"
                step="20"
                {...register("avgDailyCalories", {
                  valueAsNumber: true,
                  min: 800,
                })}
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 font-mono text-base font-semibold text-[#F4F7FB] tabular-nums focus:border-[#38BDF8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="checkin-sessions"
              className="font-mono text-[11px] text-[#94A3B8] uppercase"
            >
              SESSÕES CONCLUÍDAS NA SEMANA
            </label>
            <input
              id="checkin-sessions"
              type="number"
              min="0"
              max="14"
              {...register("sessionsCompleted", {
                valueAsNumber: true,
                min: 0,
                max: 14,
              })}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-white/[0.12] bg-[#161C28] px-3 font-mono text-base font-semibold text-[#F4F7FB] tabular-nums focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          <div>
            <span className="font-mono text-[11px] text-[#94A3B8] uppercase">
              PERCEPÇÃO DE RECUPERAÇÃO (1–5)
            </span>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as const).map((score) => {
                const active = recovery === score;
                return (
                  <button
                    key={score}
                    type="button"
                    onClick={() => setValue("recoveryScore", score)}
                    className={`hud-transition min-h-[44px] rounded-lg border font-mono text-sm font-semibold tabular-nums ${
                      active
                        ? "border-[#38BDF8] bg-[#38BDF8]/20 text-[#38BDF8]"
                        : "border-white/[0.08] bg-[#161C28] text-[#94A3B8] hover:text-[#F4F7FB]"
                    }`}
                  >
                    {score}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitCheckin.isPending}
            className="hud-transition flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-[#38BDF8]/45 bg-[#38BDF8]/20 px-4 py-2.5 font-display text-sm font-semibold text-[#F4F7FB] hover:bg-[#38BDF8]/30"
          >
            <ClipboardCheck className="h-4 w-4 text-[#00D4FF]" />
            Consolidar Check-in (+60 XP)
          </button>
        </form>
      </section>

      {/* System Deterministic Verdict + Weight Trend Chart */}
      <section className="space-y-5 lg:col-span-7">
        {latestCheckin && (
          <div className="hud-card-system p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-[#38BDF8]" />
                <h3 className="font-display text-base font-semibold text-[#F4F7FB]">
                  Veredito Determinístico do Sistema
                </h3>
              </div>
              <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                ÚLTIMO CHECK-IN: {latestCheckin.date}
              </span>
            </div>

            <div className="mt-3.5 space-y-2">
              {latestCheckin.verdictLines.map((line, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-white/[0.07] bg-[#161C28]/80 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-[#F4F7FB]"
                >
                  {line}
                </div>
              ))}
            </div>

            {latestCheckin.suggestedCalorieDelta !== 0 && (
              <div className="mt-3 flex items-center justify-between rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-3.5 py-2 font-mono text-xs text-[#F59E0B]">
                <span>AJUSTE CALÓRICO RECOMENDADO</span>
                <strong className="tabular-nums">
                  {latestCheckin.suggestedCalorieDelta > 0 ? "+" : ""}
                  {latestCheckin.suggestedCalorieDelta} kcal/dia
                </strong>
              </div>
            )}
          </div>
        )}

        <div className="hud-card min-w-0 p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="font-mono text-[11px] tracking-[0.08em] text-[#526075] uppercase">
                TENDÊNCIA METABÓLICA
              </p>
              <h3 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
                Evolução do Peso Corporal (kg)
              </h3>
            </div>
            <span className="font-mono text-xs text-[#38BDF8] tabular-nums">
              {state.profile.weightKg.toFixed(1)} kg atual
            </span>
          </div>

          <div className="h-[240px] w-full min-w-0">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart
                data={weightChartData}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.26} />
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
                  domain={["dataMin - 1", "dataMax + 1"]}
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
                    "Peso",
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="weightKg"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  fill="url(#weightGrad)"
                  dot={{ r: 3.5, fill: "#38BDF8", strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
