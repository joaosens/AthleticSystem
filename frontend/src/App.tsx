import { lazy, Suspense, useMemo, useState } from "react";
import {
  Activity,
  ClipboardCheck,
  Dumbbell,
  Flag,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  calculateOverallAthleteRank,
  calculateTotalXpAndLevel,
  useApiHealth,
  useAthleteSystem,
  useUpdateProfile,
  type ShareCardPayload,
} from "./api";
import { ShareCardModal } from "./components/ShareCardModal";
import {
  SystemNotification,
  type SystemToastData,
} from "./components/SystemNotification";

const CheckinPage = lazy(() =>
  import("./pages/CheckinPage").then((module) => ({ default: module.CheckinPage }))
);
const DashboardPage = lazy(() =>
  import("./pages/DashboardPage").then((module) => ({ default: module.DashboardPage }))
);
const GoalsPage = lazy(() =>
  import("./pages/GoalsPage").then((module) => ({ default: module.GoalsPage }))
);
const ProfilePage = lazy(() =>
  import("./pages/ProfilePage").then((module) => ({ default: module.ProfilePage }))
);
const WorkoutPage = lazy(() =>
  import("./pages/WorkoutPage").then((module) => ({ default: module.WorkoutPage }))
);

type AppTab = "dashboard" | "workout" | "goals" | "checkin" | "profile";

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: typeof Activity;
}> = [
  { id: "dashboard", label: "Status HUD", shortLabel: "Status", icon: Activity },
  { id: "workout", label: "Registrar Treino", shortLabel: "Treino", icon: Dumbbell },
  { id: "goals", label: "Metas & Checkpoints", shortLabel: "Metas", icon: Flag },
  { id: "checkin", label: "Check-in Semanal", shortLabel: "Check-in", icon: ClipboardCheck },
  { id: "profile", label: "Perfil & Ranks", shortLabel: "Perfil", icon: User },
];

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>("dashboard");
  const [toast, setToast] = useState<SystemToastData | null>(null);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(null);

  const athleteQuery = useAthleteSystem();
  const { data: state } = athleteQuery;
  const { data: health } = useApiHealth();
  const updateProfile = useUpdateProfile();

  const overallRank = useMemo(() => {
    if (!state) return null;
    return calculateOverallAthleteRank(state.workouts, state.profile);
  }, [state]);

  const xpInfo = useMemo(() => {
    if (!state) return null;
    return calculateTotalXpAndLevel(state);
  }, [state]);

  if (!state || !overallRank || !xpInfo) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080A0F] px-5 text-[#F4F7FB]">
        <section className="w-full max-w-md rounded-xl border border-white/[0.08] bg-[#10141D] p-6 text-center">
          <img src="/favicon.svg" alt="" className="mx-auto h-10 w-10" />
          <p className="mt-5 font-mono text-[11px] tracking-[0.12em] text-[#38BDF8]">
            {athleteQuery.isError ? "FALHA DE TELEMETRIA" : "SISTEMA ATLÉTICO"}
          </p>
          <h1 className="mt-2 font-display text-lg font-semibold">
            {athleteQuery.isError
              ? "Não foi possível carregar os dados"
              : "Inicializando telemetria"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
            {athleteQuery.isError
              ? "Verifique a disponibilidade da API e tente novamente."
              : "Sincronizando perfil, histórico e métricas de performance."}
          </p>
          {athleteQuery.isError ? (
            <button
              type="button"
              onClick={() => void athleteQuery.refetch()}
              className="hud-transition mt-5 min-h-[44px] rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-4 text-sm font-medium text-[#F4F7FB] hover:bg-[#38BDF8]/20"
            >
              Tentar novamente
            </button>
          ) : (
            <div className="mx-auto mt-5 h-1 w-40 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-[#38BDF8]" />
            </div>
          )}
        </section>
      </div>
    );
  }

  const toggleSound = () => {
    void updateProfile.mutateAsync({ soundEnabled: !state.profile.soundEnabled });
  };

  return (
    <div className="min-h-screen bg-[#080A0F] text-[#F4F7FB]">
      {/* Desktop Slim Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col justify-between border-r border-white/[0.07] bg-[#080A0F] p-4 lg:flex">
        <div>
          <div className="flex items-center gap-2.5 px-2 py-2">
            <img
              src="/favicon.svg"
              alt="Athletic System"
              className="h-8 w-8 rounded-lg"
            />
            <div>
              <p className="font-display text-sm font-bold tracking-tight text-[#F4F7FB]">
                ATHLETIC SYSTEM
              </p>
              <p className="font-mono text-[10px] tracking-[0.08em] text-[#526075]">
                BIOMETRIC OS v1.0
              </p>
            </div>
          </div>

          <nav className="mt-6 space-y-1" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`hud-transition flex min-h-[44px] w-full items-center gap-3 rounded-[10px] border px-3 py-2 text-left text-sm font-medium ${
                    active
                      ? "border-[#38BDF8]/40 bg-[#38BDF8]/12 text-[#F4F7FB]"
                      : "border-transparent text-[#94A3B8] hover:border-white/[0.06] hover:bg-[#10141D] hover:text-[#F4F7FB]"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      active ? "text-[#38BDF8]" : "text-[#526075]"
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="rounded-[10px] border border-white/[0.07] bg-[#10141D] p-3">
          <div className="flex items-center gap-2.5">
            <img
              src={`/ranks/${overallRank.tier}.svg`}
              alt={overallRank.label}
              className="h-9 w-9 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <p className="truncate font-display text-xs font-semibold text-[#F4F7FB]">
                {state.profile.name}
              </p>
              <p
                className="font-mono text-[11px] font-semibold"
                style={{ color: overallRank.color }}
              >
                {overallRank.label} · NV {xpInfo.level}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="pb-24 lg:pb-10 lg:pl-60">
        {/* Sticky Obsidian Glass Top Bar */}
        <header
          className="sticky top-0 z-20 border-b border-white/[0.07] backdrop-blur-md"
          style={{ backgroundColor: "var(--bg-glass)" }}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <img
                src="/favicon.svg"
                alt="Athletic System"
                className="h-7 w-7 rounded-md"
              />
              <span className="font-display text-sm font-bold tracking-tight text-[#F4F7FB]">
                ATHLETIC SYSTEM
              </span>
            </div>

            <div className="hidden items-center gap-2 lg:flex">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: health ? "#10B981" : "#F59E0B",
                }}
              />
              <span className="font-mono text-[11px] tracking-[0.08em] text-[#94A3B8] uppercase">
                {health
                  ? `API ONLINE // ENGINE v${health.algoVersion} (${health.database.toUpperCase()})`
                  : "MODO LOCAL // OFFLINE"}{" "}
                · {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#10141D] px-2.5 py-1.5">
                <img
                  src={`/ranks/${overallRank.tier}.svg`}
                  alt={overallRank.label}
                  className="h-5 w-5 object-contain"
                />
                <span
                  className="font-mono text-[11px] font-semibold"
                  style={{ color: overallRank.color }}
                >
                  {overallRank.label}
                </span>
                <span className="font-mono text-[11px] text-[#526075] tabular-nums">
                  NV {xpInfo.level}
                </span>
              </div>

              <button
                type="button"
                onClick={toggleSound}
                aria-label={
                  state.profile.soundEnabled
                    ? "Desativar efeitos sonoros táticos"
                    : "Ativar efeitos sonoros táticos"
                }
                className="hud-transition inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#10141D] px-2.5 py-1.5 font-mono text-[11px] text-[#94A3B8] hover:border-[#38BDF8]/40 hover:text-[#F4F7FB]"
              >
                {state.profile.soundEnabled ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-[#38BDF8]" />
                    <span className="hidden sm:inline">SFX ON</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-[#526075]" />
                    <span className="hidden sm:inline">SFX OFF</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          <Suspense
            fallback={
              <div className="hud-card flex min-h-40 items-center justify-center p-5 font-mono text-[11px] tracking-[0.08em] text-[#38BDF8]">
                CARREGANDO MÓDULO...
              </div>
            }
          >
            {activeTab === "dashboard" && (
              <DashboardPage
                state={state}
                onOpenShare={setSharePayload}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === "workout" && (
              <WorkoutPage state={state} onNotify={setToast} />
            )}
            {activeTab === "goals" && (
              <GoalsPage state={state} onNotify={setToast} />
            )}
            {activeTab === "checkin" && (
              <CheckinPage state={state} onNotify={setToast} />
            )}
            {activeTab === "profile" && (
              <ProfilePage
                state={state}
                onNotify={setToast}
                onOpenShare={setSharePayload}
              />
            )}
          </Suspense>
        </main>
      </div>

      {/* Mobile Bottom Glass Navigation Bar */}
      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/[0.08] backdrop-blur-md lg:hidden"
        style={{ backgroundColor: "var(--bg-glass)" }}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-1.5 font-mono text-[10px] ${
                active ? "text-[#38BDF8]" : "text-[#94A3B8]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Non-blocking System Notification & 9:16 Share Modal */}
      <SystemNotification
        toast={toast}
        onDismiss={() => setToast(null)}
        onOpenShare={setSharePayload}
      />
      <ShareCardModal
        payload={sharePayload}
        onClose={() => setSharePayload(null)}
      />
    </div>
  );
}

export default App;
