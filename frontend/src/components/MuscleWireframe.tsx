import { useState } from "react";
import type { MuscleGroup } from "../api";

interface MuscleWireframeProps {
  weeklyVolume: Record<MuscleGroup, number>;
}

function getVolumeStatus(sets: number): {
  label: string;
  color: string;
  fillAlpha: number;
  stroke: string;
} {
  if (sets >= 15) {
    return {
      label: "Alto Volume",
      color: "#F59E0B",
      fillAlpha: 0.42,
      stroke: "#38BDF8",
    };
  }
  if (sets >= 4) {
    return {
      label: "Faixa Ótima",
      color: "#10B981",
      fillAlpha: Math.min(0.36, 0.14 + sets * 0.015),
      stroke: "#38BDF8",
    };
  }
  return {
    label: "Sub-estímulo",
    color: "#94A3B8",
    fillAlpha: sets > 0 ? 0.08 : 0.03,
    stroke: sets > 0 ? "rgba(56, 189, 248, 0.45)" : "#334155",
  };
}

export function MuscleWireframe({ weeklyVolume }: MuscleWireframeProps) {
  const [selected, setSelected] = useState<MuscleGroup>("Peitoral");

  const selectedSets = weeklyVolume[selected] ?? 0;
  const selectedStatus = getVolumeStatus(selectedSets);

  const styleFor = (group: MuscleGroup) => {
    const sets = weeklyVolume[group] ?? 0;
    const st = getVolumeStatus(sets);
    const isActive = selected === group;
    return {
      fill: `rgba(56, 189, 248, ${isActive ? Math.max(0.38, st.fillAlpha) : st.fillAlpha})`,
      stroke: isActive ? "#00D4FF" : st.stroke,
      strokeWidth: isActive ? 2 : 1.25,
      cursor: "pointer",
      transition: "all 180ms cubic-bezier(0.16, 1, 0.3, 1)",
    };
  };

  return (
    <div className="hud-card flex h-full flex-col justify-between p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] tracking-[0.08em] text-[#526075] uppercase">
            DISTRIBUIÇÃO BIOMÉTRICA // 7 DIAS
          </p>
          <h3 className="font-display mt-0.5 text-base font-semibold text-[#F4F7FB]">
            Mapa Anatômico de Volume
          </h3>
        </div>
        <span className="rounded-md border border-white/[0.08] bg-[#161C28] px-2.5 py-1 font-mono text-[11px] text-[#38BDF8] tabular-nums">
          {Object.values(weeklyVolume).reduce((a, b) => a + b, 0)} séries/7d
        </span>
      </div>

      <div className="my-3 flex items-center justify-center rounded-[10px] border border-white/[0.05] bg-[#080A0F] p-3">
        <svg
          viewBox="0 0 640 410"
          className="h-60 w-full max-w-[520px]"
          role="img"
          aria-label="Diagrama anatômico anterior e posterior de volume semanal"
        >
          <defs>
            <pattern
              id="hud-grid"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="rgba(255,255,255,0.03)"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="640" height="410" fill="url(#hud-grid)" rx="8" />

          {/* ANTERIOR */}
          <g>
            <ellipse
              cx="165"
              cy="46"
              rx="17"
              ry="21"
              fill="#10141D"
              stroke="#334155"
              strokeWidth="1.2"
            />
            <path
              d="M155 66 L152 82 L178 82 L175 66 Z"
              fill="#10141D"
              stroke="#334155"
              strokeWidth="1.2"
            />

            {/* Ombros */}
            <path
              d="M152 82 L118 90 C108 95 104 112 109 126 L125 122 L132 96 Z"
              style={styleFor("Ombros")}
              onClick={() => setSelected("Ombros")}
            />
            <path
              d="M178 82 L212 90 C222 95 226 112 221 126 L205 122 L198 96 Z"
              style={styleFor("Ombros")}
              onClick={() => setSelected("Ombros")}
            />

            {/* Peitoral */}
            <path
              d="M132 96 L164 100 L164 130 C148 132 134 126 128 116 Z"
              style={styleFor("Peitoral")}
              onClick={() => setSelected("Peitoral")}
            />
            <path
              d="M198 96 L166 100 L166 130 C182 132 196 126 202 116 Z"
              style={styleFor("Peitoral")}
              onClick={() => setSelected("Peitoral")}
            />

            {/* Biceps */}
            <path
              d="M109 126 L100 164 L116 168 L125 128 Z"
              style={styleFor("Bíceps")}
              onClick={() => setSelected("Bíceps")}
            />
            <path
              d="M221 126 L230 164 L214 168 L205 128 Z"
              style={styleFor("Bíceps")}
              onClick={() => setSelected("Bíceps")}
            />
            {/* Forearms */}
            <path
              d="M100 166 L90 210 L103 214 L114 170 Z"
              fill="#10141D"
              stroke="#334155"
              strokeWidth="1.1"
            />
            <path
              d="M230 166 L240 210 L227 214 L216 170 Z"
              fill="#10141D"
              stroke="#334155"
              strokeWidth="1.1"
            />

            {/* Core */}
            <path
              d="M136 132 L194 132 L189 204 L165 212 L141 204 Z"
              style={styleFor("Core")}
              onClick={() => setSelected("Core")}
            />

            {/* Quadríceps */}
            <path
              d="M135 210 L162 216 L158 300 L134 298 C128 268 128 236 135 210 Z"
              style={styleFor("Quadríceps")}
              onClick={() => setSelected("Quadríceps")}
            />
            <path
              d="M195 210 L168 216 L172 300 L196 298 C202 268 202 236 195 210 Z"
              style={styleFor("Quadríceps")}
              onClick={() => setSelected("Quadríceps")}
            />

            {/* Panturrilhas Anterior */}
            <path
              d="M136 304 L156 304 L152 378 L138 378 Z"
              style={styleFor("Panturrilhas")}
              onClick={() => setSelected("Panturrilhas")}
            />
            <path
              d="M194 304 L174 304 L178 378 L192 378 Z"
              style={styleFor("Panturrilhas")}
              onClick={() => setSelected("Panturrilhas")}
            />
          </g>

          {/* POSTERIOR */}
          <g>
            <ellipse
              cx="475"
              cy="46"
              rx="17"
              ry="21"
              fill="#10141D"
              stroke="#334155"
              strokeWidth="1.2"
            />
            <path
              d="M460 66 L440 86 L475 110 L510 86 L490 66 Z"
              style={styleFor("Costas")}
              onClick={() => setSelected("Costas")}
            />

            {/* Rear Deltoids */}
            <path
              d="M440 86 L422 94 C416 103 416 116 421 126 L438 120 Z"
              style={styleFor("Ombros")}
              onClick={() => setSelected("Ombros")}
            />
            <path
              d="M510 86 L528 94 C534 103 534 116 529 126 L512 120 Z"
              style={styleFor("Ombros")}
              onClick={() => setSelected("Ombros")}
            />

            {/* Costas / Lats */}
            <path
              d="M438 96 L475 112 L475 176 L448 166 L436 124 Z"
              style={styleFor("Costas")}
              onClick={() => setSelected("Costas")}
            />
            <path
              d="M512 96 L475 112 L475 176 L502 166 L514 124 Z"
              style={styleFor("Costas")}
              onClick={() => setSelected("Costas")}
            />

            {/* Tríceps */}
            <path
              d="M421 126 L412 164 L428 168 L437 128 Z"
              style={styleFor("Tríceps")}
              onClick={() => setSelected("Tríceps")}
            />
            <path
              d="M529 126 L538 164 L522 168 L513 128 Z"
              style={styleFor("Tríceps")}
              onClick={() => setSelected("Tríceps")}
            />
            {/* Forearms */}
            <path
              d="M412 166 L402 210 L415 214 L426 170 Z"
              fill="#10141D"
              stroke="#334155"
              strokeWidth="1.1"
            />
            <path
              d="M538 166 L548 210 L535 214 L524 170 Z"
              fill="#10141D"
              stroke="#334155"
              strokeWidth="1.1"
            />

            {/* Posterior / Glúteos */}
            <path
              d="M446 180 L474 180 L474 226 L442 222 C438 206 440 192 446 180 Z"
              style={styleFor("Posterior / Glúteos")}
              onClick={() => setSelected("Posterior / Glúteos")}
            />
            <path
              d="M504 180 L476 180 L476 226 L508 222 C512 206 510 192 504 180 Z"
              style={styleFor("Posterior / Glúteos")}
              onClick={() => setSelected("Posterior / Glúteos")}
            />
            <path
              d="M444 226 L472 230 L468 300 L446 298 Z"
              style={styleFor("Posterior / Glúteos")}
              onClick={() => setSelected("Posterior / Glúteos")}
            />
            <path
              d="M506 226 L478 230 L482 300 L504 298 Z"
              style={styleFor("Posterior / Glúteos")}
              onClick={() => setSelected("Posterior / Glúteos")}
            />

            {/* Panturrilhas Posterior */}
            <path
              d="M446 304 L467 304 L463 378 L449 378 Z"
              style={styleFor("Panturrilhas")}
              onClick={() => setSelected("Panturrilhas")}
            />
            <path
              d="M504 304 L483 304 L487 378 L501 378 Z"
              style={styleFor("Panturrilhas")}
              onClick={() => setSelected("Panturrilhas")}
            />
          </g>

          <line
            x1="320"
            y1="20"
            x2="320"
            y2="390"
            stroke="rgba(255,255,255,0.07)"
            strokeDasharray="4 6"
          />
          <text
            x="165"
            y="400"
            textAnchor="middle"
            fill="#526075"
            fontFamily="JetBrains Mono, monospace"
            fontSize="11"
            letterSpacing="2"
          >
            ANTERIOR
          </text>
          <text
            x="475"
            y="400"
            textAnchor="middle"
            fill="#526075"
            fontFamily="JetBrains Mono, monospace"
            fontSize="11"
            letterSpacing="2"
          >
            POSTERIOR
          </text>
        </svg>
      </div>

      {/* Interactive readout footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-white/[0.07] bg-[#161C28] px-3.5 py-2.5">
        <div>
          <span className="font-mono text-[10px] tracking-[0.08em] text-[#526075] uppercase">
            ZONA SELECIONADA
          </span>
          <p className="font-display text-sm font-semibold text-[#F4F7FB]">
            {selected}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="font-mono text-[10px] text-[#526075] uppercase">
              VOLUME / 7D
            </span>
            <p className="font-mono text-sm font-semibold text-[#38BDF8] tabular-nums">
              {selectedSets} séries
            </p>
          </div>
          <span
            className="rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium"
            style={{
              color: selectedStatus.color,
              borderColor: `${selectedStatus.color}44`,
              backgroundColor: `${selectedStatus.color}12`,
            }}
          >
            {selectedStatus.label}
          </span>
        </div>
      </div>
    </div>
  );
}
