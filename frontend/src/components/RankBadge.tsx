import type { RankClassification, RankTier } from "../api";

interface RankBadgeProps {
  rank: RankClassification;
  size?: "sm" | "md" | "lg";
  showProgress?: boolean;
  justPromoted?: boolean;
}

const TIER_BORDER_STYLE: Record<RankTier, string> = {
  bronze: "rgba(205, 127, 50, 0.35)",
  silver: "rgba(203, 213, 225, 0.35)",
  gold: "rgba(251, 191, 36, 0.4)",
  platinum: "rgba(45, 212, 191, 0.4)",
  diamond: "rgba(96, 165, 250, 0.42)",
  legendary: "rgba(225, 29, 72, 0.45)",
};

export function RankBadge({
  rank,
  size = "md",
  showProgress = false,
  justPromoted = false,
}: RankBadgeProps) {
  const iconDims =
    size === "sm" ? "h-8 w-8" : size === "lg" ? "h-16 w-16" : "h-11 w-11";
  const labelSize =
    size === "sm" ? "text-xs" : size === "lg" ? "text-lg" : "text-sm";

  return (
    <div
      className="relative overflow-hidden rounded-[10px] border bg-[#10141D] px-3 py-2"
      style={{ borderColor: TIER_BORDER_STYLE[rank.tier] }}
    >
      {justPromoted && (
        <div
          aria-hidden="true"
          className="animate-rank-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2"
          style={{
            background: `linear-gradient(90deg, transparent, ${rank.color}55, transparent)`,
          }}
        />
      )}

      <div className="relative flex items-center gap-3">
        <img
          src={`/ranks/${rank.tier}.svg`}
          alt={`Insígnia ${rank.label}`}
          className={`${iconDims} shrink-0 object-contain`}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`font-display font-semibold tracking-tight ${labelSize}`}
              style={{
                color: rank.color,
              }}
            >
              {rank.label}
            </span>
            {showProgress && (
              <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                {rank.progressPct}%
              </span>
            )}
          </div>

          {showProgress && (
            <div className="mt-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="hud-transition h-full rounded-full"
                  style={{
                    width: `${rank.progressPct}%`,
                    background:
                      rank.tier === "legendary"
                        ? "linear-gradient(90deg, #E11D48, #C084FC)"
                        : rank.color,
                  }}
                />
              </div>
              <p className="mt-1 truncate font-mono text-[10px] text-[#526075] tabular-nums">
                PRÓX: {rank.nextMilestoneLabel}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
