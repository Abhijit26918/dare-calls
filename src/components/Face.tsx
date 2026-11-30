// Pure SVG cartoon faces. No hooks, no CSS classes: the same component renders in the
// browser (animated by props) and inside next/og share images. Parts are called as plain
// functions (not <Part />) because next/og only accepts intrinsic elements inside <svg>.
import type { Expression, FaceKind } from "@/lib/scenarios";

export interface FaceProps {
  kind: FaceKind;
  expression?: Expression;
  /** 0..1, how open the mouth is (driven by the live audio level). */
  mouth?: number;
  blink?: boolean;
  /** 0..1, red face + steam (Papa's BP). */
  heat?: number;
  /** -1..1, pupil direction. */
  look?: number;
  /** Head tilt in degrees and vertical bob in px. */
  tilt?: number;
  bob?: number;
  size?: number;
  /** Scale to the parent's width instead of a fixed pixel size (responsive layouts). */
  fluid?: boolean;
}

const INK = "#1c1917";
const SW = 3.5;

interface Look {
  skin: string;
  skinShade: string;
  outfit: string;
  hair: string;
}

const LOOKS: Record<FaceKind, Look> = {
  papa: { skin: "#e3a873", skinShade: "#c98d5a", outfit: "#9f1239", hair: "#d4d4d8" },
  mummy: { skin: "#d99a6c", skinShade: "#bf7f52", outfit: "#db2777", hair: "#1f1b18" },
  boss: { skin: "#f2c48d", skinShade: "#d9a56c", outfit: "#1e3a8a", hair: "#8a5a2b" },
  rex: { skin: "#e8b48a", skinShade: "#cc956b", outfit: "#18181b", hair: "#111111" },
  dev: { skin: "#b97a45", skinShade: "#9c6334", outfit: "#2563eb", hair: "#1a1a1a" },
  maya: { skin: "#f3c9a5", skinShade: "#ddb08a", outfit: "#059669", hair: "#9a3412" },
};

const BROWS: Record<Expression, { y: number; tilt: number }> = {
  neutral: { y: 0, tilt: 0 },
  happy: { y: -4, tilt: -3 },
  laughing: { y: -7, tilt: -4 },
  angry: { y: 5, tilt: 13 },
  shocked: { y: -13, tilt: -2 },
  sad: { y: -3, tilt: -11 },
  suspicious: { y: 3, tilt: 7 },
};

const MOUTHS: Record<Expression, { w: number; curve: number; minOpen: number; dx: number }> = {
  neutral: { w: 18, curve: 3, minOpen: 0, dx: 0 },
  happy: { w: 23, curve: 10, minOpen: 0, dx: 0 },
  laughing: { w: 25, curve: 12, minOpen: 0.55, dx: 0 },
  angry: { w: 18, curve: -8, minOpen: 0, dx: 0 },
  shocked: { w: 11, curve: 0, minOpen: 0.65, dx: 0 },
  sad: { w: 17, curve: -10, minOpen: 0, dx: 0 },
  suspicious: { w: 15, curve: -2, minOpen: 0, dx: 5 },
};

function Brows({ e, color }: { e: Expression; color: string }) {
  const b = BROWS[e];
  const by = 80 + b.y;
  const thick = 6;
  const left = `M 80 ${by - b.tilt * 0.3} Q 94 ${by - 7 - b.tilt * 0.1} 108 ${by + b.tilt * 0.6}`;
  const rTilt = e === "suspicious" ? -4 : b.tilt;
  const rY = e === "suspicious" ? by - 9 : by;
  const right = `M 160 ${rY - rTilt * 0.3} Q 146 ${rY - 7 - rTilt * 0.1} 132 ${rY + rTilt * 0.6}`;
  return (
    <g>
      <path d={left} stroke={color} strokeWidth={thick} fill="none" strokeLinecap="round" />
      <path d={right} stroke={color} strokeWidth={thick} fill="none" strokeLinecap="round" />
    </g>
  );
}

function Eyes({ e, blink, look }: { e: Expression; blink: boolean; look: number }) {
  const eyes = [95, 145];
  if (e === "laughing") {
    return (
      <g>
        {eyes.map((x) => (
          <path key={x} d={`M ${x - 11} 104 Q ${x} 90 ${x + 11} 104`} stroke={INK} strokeWidth={4.5} fill="none" strokeLinecap="round" />
        ))}
      </g>
    );
  }
  if (blink) {
    return (
      <g>
        {eyes.map((x) => (
          <path key={x} d={`M ${x - 11} 101 Q ${x} 105 ${x + 11} 101`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
        ))}
      </g>
    );
  }
  const ry = e === "shocked" ? 15 : e === "suspicious" ? 6.5 : e === "angry" ? 9 : 12;
  const rx = e === "shocked" ? 13 : 11;
  const py = e === "sad" ? 104 : 101;
  const pr = e === "shocked" ? 4.5 : 5.5;
  return (
    <g>
      {eyes.map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={100} rx={rx} ry={ry} fill="#ffffff" stroke={INK} strokeWidth={3} />
          <circle cx={x + look * 3.5} cy={py} r={Math.min(pr, ry - 1)} fill={INK} />
          <circle cx={x + look * 3.5 + 1.8} cy={py - 2} r={1.6} fill="#ffffff" />
        </g>
      ))}
    </g>
  );
}

function Mouth({ e, open }: { e: Expression; open: number }) {
  const m = MOUTHS[e];
  const o = Math.max(open, m.minOpen);
  const y = 152;
  const x = 120 + m.dx;
  const lx = x - m.w;
  const rx = x + m.w;
  const cy = y - m.curve * 0.4;
  if (o < 0.08) {
    return <path d={`M ${lx} ${cy} Q ${x} ${y + m.curve * 0.9} ${rx} ${cy}`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />;
  }
  const upper = y + m.curve * 0.5 - o * 4;
  const lower = y + m.curve * 0.6 + o * 30 + 2;
  return (
    <g>
      <path d={`M ${lx} ${cy} Q ${x} ${upper} ${rx} ${cy} Q ${x} ${lower} ${lx} ${cy} Z`} fill="#7f1d1d" stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
      {o > 0.35 && <ellipse cx={x} cy={(upper + lower) / 2 + o * 6} rx={m.w * 0.45} ry={3 + o * 3} fill="#f87171" />}
    </g>
  );
}

function BackLayer({ kind, look }: { kind: FaceKind; look: Look }) {
  switch (kind) {
    case "mummy":
      return (
        <g>
          <circle cx={120} cy={40} r={26} fill={look.hair} stroke={INK} strokeWidth={SW} />
          <ellipse cx={120} cy={106} rx={70} ry={76} fill={look.hair} stroke={INK} strokeWidth={SW} />
        </g>
      );
    case "maya":
      return <path d="M 52 110 Q 48 30 120 32 Q 192 30 188 110 L 196 200 Q 120 214 44 200 Z" fill={look.hair} stroke={INK} strokeWidth={SW} />;
    default:
      return null;
  }
}

function Body({ kind, look }: { kind: FaceKind; look: Look }) {
  const shoulders = "M 26 262 Q 34 198 120 190 Q 206 198 214 262 Z";
  return (
    <g>
      <rect x={103} y={166} width={34} height={34} fill={look.skinShade} stroke={INK} strokeWidth={SW} />
      <path d={shoulders} fill={look.outfit} stroke={INK} strokeWidth={SW} />
      {kind === "papa" && (
        <g>
          <path d="M 98 192 L 120 222 L 142 192 Z" fill="#fafaf9" stroke={INK} strokeWidth={3} />
          <path d="M 98 192 L 88 212 L 112 210 Z M 142 192 L 152 212 L 128 210 Z" fill="#fafaf9" stroke={INK} strokeWidth={3} />
        </g>
      )}
      {kind === "boss" && (
        <g>
          <path d="M 100 192 L 120 236 L 140 192 Z" fill="#ffffff" stroke={INK} strokeWidth={3} />
          <path d="M 114 198 L 126 198 L 130 240 L 120 252 L 110 240 Z" fill="#dc2626" stroke={INK} strokeWidth={3} />
          <path d="M 100 192 L 92 216 L 118 206 Z M 140 192 L 148 216 L 122 206 Z" fill="#1e40af" stroke={INK} strokeWidth={3} />
        </g>
      )}
      {kind === "mummy" && <path d="M 60 222 Q 120 196 170 262" stroke="#facc15" strokeWidth={9} fill="none" />}
      {kind === "rex" && (
        <g>
          <path d="M 70 196 Q 120 232 170 196" stroke="#3f3f46" strokeWidth={6} fill="none" />
          <line x1={104} y1={214} x2={102} y2={246} stroke="#d4d4d8" strokeWidth={3} />
          <line x1={136} y1={214} x2={138} y2={246} stroke="#d4d4d8" strokeWidth={3} />
        </g>
      )}
      {kind === "dev" && (
        <g>
          <path d="M 100 192 L 120 212 L 140 192" stroke="#ffffff" strokeWidth={4} fill="none" />
          <path d="M 92 196 L 112 250 M 148 196 L 128 250" stroke="#fbbf24" strokeWidth={3} />
          <rect x={108} y={246} width={24} height={14} rx={2} fill="#ffffff" stroke={INK} strokeWidth={2} />
        </g>
      )}
      {kind === "maya" && <path d="M 100 192 L 120 222 L 140 192" stroke="#fef3c7" strokeWidth={6} fill="none" />}
    </g>
  );
}

function FrontHair({ kind, look }: { kind: FaceKind; look: Look }) {
  switch (kind) {
    case "papa":
      return (
        <g>
          <ellipse cx={62} cy={92} rx={11} ry={22} fill={look.hair} stroke={INK} strokeWidth={3} />
          <ellipse cx={178} cy={92} rx={11} ry={22} fill={look.hair} stroke={INK} strokeWidth={3} />
          <path d="M 104 46 Q 112 34 122 44 Q 130 34 138 46" stroke={look.hair} strokeWidth={5} fill="none" strokeLinecap="round" />
        </g>
      );
    case "mummy":
      return (
        <g>
          <path d="M 120 46 Q 76 48 58 112 Q 72 66 120 60 Z" fill={look.hair} stroke={INK} strokeWidth={3} />
          <path d="M 120 46 Q 164 48 182 112 Q 168 66 120 60 Z" fill={look.hair} stroke={INK} strokeWidth={3} />
          <line x1={120} y1={46} x2={120} y2={60} stroke="#dc2626" strokeWidth={3} />
        </g>
      );
    case "boss":
      return <path d="M 58 104 Q 54 38 120 38 Q 186 40 182 102 Q 172 64 140 60 Q 100 56 80 72 Q 66 84 58 104 Z" fill={look.hair} stroke={INK} strokeWidth={SW} />;
    case "rex":
      return (
        <path
          d="M 56 102 L 54 64 L 72 74 L 74 38 L 94 60 L 104 28 L 120 56 L 136 26 L 146 58 L 166 36 L 168 72 L 186 62 L 184 102 Q 160 62 120 64 Q 80 62 56 102 Z"
          fill={look.hair}
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
      );
    case "dev":
      return <path d="M 60 96 Q 58 42 120 42 Q 182 42 180 96 Q 176 66 120 62 Q 64 66 60 96 Z" fill={look.hair} stroke={INK} strokeWidth={SW} />;
    case "maya":
      return <path d="M 58 104 Q 60 40 124 42 Q 182 44 182 104 Q 160 60 110 66 Q 80 72 58 104 Z" fill={look.hair} stroke={INK} strokeWidth={SW} />;
  }
}

function Accessories({ kind, mouth }: { kind: FaceKind; mouth: number }) {
  switch (kind) {
    case "papa":
      return (
        <g>
          <rect x={78} y={88} width={34} height={26} rx={6} fill="rgba(255,255,255,0.15)" stroke={INK} strokeWidth={4} />
          <rect x={128} y={88} width={34} height={26} rx={6} fill="rgba(255,255,255,0.15)" stroke={INK} strokeWidth={4} />
          <line x1={112} y1={98} x2={128} y2={98} stroke={INK} strokeWidth={4} />
          <path
            d={`M 92 ${144 - mouth * 4} Q 106 ${131 - mouth * 4} 120 ${139 - mouth * 4} Q 134 ${131 - mouth * 4} 148 ${144 - mouth * 4} Q 136 ${150 - mouth * 4} 120 ${145 - mouth * 4} Q 104 ${150 - mouth * 4} 92 ${144 - mouth * 4} Z`}
            fill="#57534e"
            stroke={INK}
            strokeWidth={3}
          />
        </g>
      );
    case "mummy":
      return (
        <g>
          <circle cx={120} cy={82} r={4.5} fill="#dc2626" />
          <circle cx={58} cy={132} r={6} fill="#facc15" stroke={INK} strokeWidth={2} />
          <circle cx={182} cy={132} r={6} fill="#facc15" stroke={INK} strokeWidth={2} />
        </g>
      );
    case "dev":
      return (
        <g>
          <circle cx={95} cy={100} r={17} fill="none" stroke={INK} strokeWidth={3.5} />
          <circle cx={145} cy={100} r={17} fill="none" stroke={INK} strokeWidth={3.5} />
          <line x1={112} y1={100} x2={128} y2={100} stroke={INK} strokeWidth={3.5} />
        </g>
      );
    case "rex":
      return (
        <g fill={INK} opacity={0.3}>
          {[
            [86, 160], [96, 168], [108, 172], [132, 172], [144, 168], [154, 160], [100, 178], [140, 178], [120, 180],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={1.8} />
          ))}
        </g>
      );
    default:
      return null;
  }
}

export default function Face({
  kind,
  expression = "neutral",
  mouth = 0,
  blink = false,
  heat = 0,
  look = 0,
  tilt = 0,
  bob = 0,
  size = 240,
  fluid = false,
}: FaceProps) {
  const lk = LOOKS[kind];
  const blush = expression === "happy" || expression === "laughing" || kind === "mummy" || kind === "maya";
  return (
    <svg
      width={fluid ? "100%" : size}
      height={fluid ? undefined : (size * 262) / 240}
      viewBox="0 0 240 262"
      xmlns="http://www.w3.org/2000/svg"
      style={fluid ? { display: "block", height: "auto" } : undefined}
    >
      <g transform={`translate(0 ${bob}) rotate(${tilt} 120 200)`}>
        {BackLayer({ kind, look: lk })}
        {Body({ kind, look: lk })}
        <ellipse cx={58} cy={114} rx={10} ry={15} fill={lk.skin} stroke={INK} strokeWidth={SW} />
        <ellipse cx={182} cy={114} rx={10} ry={15} fill={lk.skin} stroke={INK} strokeWidth={SW} />
        <ellipse cx={120} cy={112} rx={62} ry={70} fill={lk.skin} stroke={INK} strokeWidth={SW} />
        {heat > 0.02 && <ellipse cx={120} cy={112} rx={60} ry={68} fill="#ef4444" opacity={Math.min(0.55, heat * 0.55)} />}
        {FrontHair({ kind, look: lk })}
        {blush && (
          <g opacity={0.45}>
            <ellipse cx={80} cy={130} rx={11} ry={6} fill="#fb7185" />
            <ellipse cx={160} cy={130} rx={11} ry={6} fill="#fb7185" />
          </g>
        )}
        {Brows({ e: expression, color: kind === "papa" ? "#52525b" : kind === "maya" ? "#7c2d12" : INK })}
        {Eyes({ e: expression, blink, look })}
        <path d="M 121 110 Q 112 128 122 131" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
        {Mouth({ e: expression, open: mouth })}
        {Accessories({ kind, mouth })}
        {expression === "shocked" && <path d="M 176 70 Q 168 86 176 92 Q 184 86 176 70 Z" fill="#7dd3fc" stroke={INK} strokeWidth={2} />}
        {heat > 0.72 && (
          <g fill="#e5e7eb" stroke={INK} strokeWidth={2} opacity={0.95}>
            <circle cx={42} cy={64} r={10} />
            <circle cx={32} cy={48} r={8} />
            <circle cx={198} cy={64} r={10} />
            <circle cx={208} cy={48} r={8} />
          </g>
        )}
      </g>
    </svg>
  );
}
