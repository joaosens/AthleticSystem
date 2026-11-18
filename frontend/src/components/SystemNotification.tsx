import { useEffect } from "react";
import { Share2, Terminal, X } from "lucide-react";
import type { ShareCardPayload } from "../api";

export interface SystemToastData {
  id: string;
  tag: string;
  message: string;
  tone: "system" | "positive" | "warning";
  sharePayload?: ShareCardPayload;
}

interface SystemNotificationProps {
  toast: SystemToastData | null;
  onDismiss: () => void;
  onOpenShare?: (payload: ShareCardPayload) => void;
}

const TONE_BORDER: Record<SystemToastData["tone"], string> = {
  system: "rgba(56, 189, 248, 0.45)",
  positive: "rgba(16, 185, 129, 0.48)",
  warning: "rgba(245, 158, 11, 0.48)",
};

const TONE_COLOR: Record<SystemToastData["tone"], string> = {
  system: "#38BDF8",
  positive: "#10B981",
  warning: "#F59E0B",
};

export function SystemNotification({
  toast,
  onDismiss,
  onOpenShare,
}: SystemNotificationProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 6500);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-toast-enter fixed top-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-md rounded-[12px] border bg-[#161C28]/95 p-4 backdrop-blur-md"
      style={{ borderColor: TONE_BORDER[toast.tone] }}
    >
      <div className="flex items-start gap-3">
        <div
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#10141D]"
          style={{ color: TONE_COLOR[toast.tone] }}
        >
          <Terminal className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span
              className="font-mono text-[11px] font-semibold tracking-[0.08em] uppercase"
              style={{ color: TONE_COLOR[toast.tone] }}
            >
              {toast.tag}
            </span>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Fechar notificação"
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#94A3B8] hover:bg-white/[0.06] hover:text-[#F4F7FB]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-1 text-sm leading-snug text-[#F4F7FB]">
            {toast.message}
          </p>

          {toast.sharePayload && onOpenShare && (
            <button
              type="button"
              onClick={() => {
                onOpenShare(toast.sharePayload!);
                onDismiss();
              }}
              className="hud-transition mt-3 inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/12 px-3 py-1.5 font-mono text-xs font-medium text-[#38BDF8] hover:bg-[#38BDF8]/20"
            >
              <Share2 className="h-3.5 w-3.5" />
              Gerar Card 9:16
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
