import { useState } from "react";
import { Download, X } from "lucide-react";
import type { ShareCardPayload } from "../api";

interface ShareCardModalProps {
  payload: ShareCardPayload | null;
  onClose: () => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function renderStoryPng(payload: ShareCardPayload): Promise<string> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas context unavailable");

  // 1. Absolute Void background
  ctx.fillStyle = "#080A0F";
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle precision telemetry grid
  ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // 3. Subtle rank aura radial gradient
  const grad = ctx.createRadialGradient(540, 620, 40, 540, 620, 520);
  grad.addColorStop(0, `${payload.rank.color}33`);
  grad.addColorStop(1, "rgba(8, 10, 15, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 4. Outer technical frame
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 2;
  ctx.strokeRect(56, 72, width - 112, height - 144);

  // Corner system accent ticks
  ctx.strokeStyle = "#38BDF8";
  ctx.lineWidth = 4;
  const corners: Array<[number, number, number, number]> = [
    [56, 72, 1, 1],
    [width - 56, 72, -1, 1],
    [56, height - 72, 1, -1],
    [width - 56, height - 72, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 48);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 48, cy);
    ctx.stroke();
  }

  // 5. Header tag
  ctx.fillStyle = "#38BDF8";
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.textAlign = "left";
  ctx.fillText("ATHLETIC SYSTEM // BIOMETRIC LOG", 108, 152);

  ctx.fillStyle = "#94A3B8";
  ctx.font = '500 26px "JetBrains Mono", monospace';
  ctx.textAlign = "right";
  ctx.fillText(payload.athleteName.toUpperCase(), width - 108, 152);

  // 6. Rank Emblem SVG
  try {
    const badgeImg = await loadImage(`/ranks/${payload.rank.tier}.svg`);
    ctx.drawImage(badgeImg, width / 2 - 190, 310, 380, 380);
  } catch {
    // Fallback polygon if image load fails
    ctx.strokeStyle = payload.rank.color;
    ctx.lineWidth = 6;
    ctx.strokeRect(width / 2 - 140, 360, 280, 280);
  }

  // 7. Rank & Title
  ctx.textAlign = "center";
  ctx.fillStyle = payload.rank.color;
  ctx.font = '700 68px "Space Grotesk", sans-serif';
  ctx.fillText(payload.rank.label.toUpperCase(), width / 2, 770);

  ctx.fillStyle = "#F4F7FB";
  ctx.font = '600 46px "Space Grotesk", sans-serif';
  ctx.fillText(payload.title, width / 2, 855);

  ctx.fillStyle = "#94A3B8";
  ctx.font = '400 28px "Inter", sans-serif';
  ctx.fillText(payload.subtitle, width / 2, 912);

  // 8. Primary Telemetry Card
  ctx.fillStyle = "#10141D";
  ctx.fillRect(108, 1010, width - 216, 420);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  ctx.strokeRect(108, 1010, width - 216, 420);

  ctx.fillStyle = "#526075";
  ctx.font = '500 26px "JetBrains Mono", monospace';
  ctx.fillText(payload.metricLabel.toUpperCase(), width / 2, 1090);

  ctx.fillStyle = "#F4F7FB";
  ctx.font = '700 124px "JetBrains Mono", monospace';
  ctx.fillText(payload.metricValue, width / 2, 1235);

  ctx.fillStyle = "#10B981";
  ctx.font = '600 34px "JetBrains Mono", monospace';
  ctx.fillText(payload.deltaText, width / 2, 1320);

  ctx.fillStyle = "#38BDF8";
  ctx.font = '500 28px "JetBrains Mono", monospace';
  ctx.fillText(payload.relativeStrengthText, width / 2, 1380);

  // 9. Rank Progress Bar
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fillRect(160, 1520, width - 320, 14);
  ctx.fillStyle = payload.rank.color;
  ctx.fillRect(
    160,
    1520,
    ((width - 320) * Math.max(4, payload.rank.progressPct)) / 100,
    14
  );

  ctx.fillStyle = "#94A3B8";
  ctx.font = '500 24px "JetBrains Mono", monospace';
  ctx.fillText(
    `PROGRESSO DO PATAMAR: ${payload.rank.progressPct}%`,
    width / 2,
    1582
  );

  // 10. Footer
  ctx.fillStyle = "#526075";
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText(
    `VERIFIED DETERMINISTIC ENGINE // ${new Date().toISOString().slice(0, 10)}`,
    width / 2,
    height - 126
  );

  return canvas.toDataURL("image/png");
}

export function ShareCardModal({ payload, onClose }: ShareCardModalProps) {
  const [exporting, setExporting] = useState(false);

  if (!payload) return null;

  const handleDownload = async () => {
    setExporting(true);
    try {
      const dataUrl = await renderStoryPng(payload);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `athletic-system-${payload.rank.tier}-${Date.now()}.png`;
      a.click();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Exportar card compartilhável 9:16"
    >
      <div className="w-full max-w-md rounded-[12px] border border-white/[0.14] bg-[#10141D] p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="font-mono text-[11px] tracking-[0.08em] text-[#38BDF8] uppercase">
              EXPORTAÇÃO DE STATUS // 1080×1920
            </p>
            <h3 className="font-display text-base font-semibold text-[#F4F7FB]">
              Card Compartilhável (9:16)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.08] bg-[#161C28] text-[#94A3B8] hover:text-[#F4F7FB]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live visual preview matching 9:16 proportions */}
        <div className="mx-auto aspect-[9/16] w-full max-w-[270px] overflow-hidden rounded-[12px] border border-white/[0.14] bg-[#080A0F] p-5">
          <div
            className="flex h-full flex-col justify-between rounded-lg border border-white/[0.08] p-4"
            style={{
              background: `radial-gradient(circle at 50% 26%, ${payload.rank.color}22 0%, rgba(8,10,15,0) 65%)`,
            }}
          >
            <div className="flex items-center justify-between font-mono text-[9px] text-[#38BDF8]">
              <span>ATHLETIC SYSTEM</span>
              <span className="text-[#94A3B8]">
                {payload.athleteName.toUpperCase()}
              </span>
            </div>

            <div className="flex flex-col items-center text-center">
              <img
                src={`/ranks/${payload.rank.tier}.svg`}
                alt={payload.rank.label}
                className="h-24 w-24 object-contain"
              />
              <span
                className="font-display mt-2 text-lg font-bold tracking-tight uppercase"
                style={{ color: payload.rank.color }}
              >
                {payload.rank.label}
              </span>
              <span className="font-display mt-1 text-sm font-semibold text-[#F4F7FB]">
                {payload.title}
              </span>
              <span className="text-[11px] text-[#94A3B8]">
                {payload.subtitle}
              </span>
            </div>

            <div className="rounded-lg border border-white/[0.1] bg-[#10141D] p-3 text-center">
              <p className="font-mono text-[9px] text-[#526075] uppercase">
                {payload.metricLabel}
              </p>
              <p className="font-mono mt-1 text-2xl font-bold text-[#F4F7FB] tabular-nums">
                {payload.metricValue}
              </p>
              <p className="font-mono mt-1 text-[11px] font-medium text-[#10B981]">
                {payload.deltaText}
              </p>
              <p className="font-mono mt-0.5 text-[10px] text-[#38BDF8]">
                {payload.relativeStrengthText}
              </p>
            </div>

            <div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.max(4, payload.rank.progressPct)}%`,
                    backgroundColor: payload.rank.color,
                  }}
                />
              </div>
              <p className="mt-2 text-center font-mono text-[9px] text-[#526075]">
                VERIFIED BIOMETRIC LOG
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={exporting}
          className="hud-transition mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-4 py-2.5 font-display text-sm font-semibold text-[#F4F7FB] hover:bg-[#38BDF8]/25 disabled:opacity-50"
        >
          <Download className="h-4 w-4 text-[#38BDF8]" />
          {exporting ? "Renderizando PNG 1080×1920..." : "Baixar Card PNG (9:16)"}
        </button>
      </div>
    </div>
  );
}
