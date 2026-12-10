import { useId, type ReactNode } from "react";

/**
 * Kalam's own 3D-style icons, drawn in Robokalam colours (navy, sky, green, orange, plus a
 * warm red and yellow). Every solid shape gets a darker "extrusion" underneath, a top-lit
 * gradient face, a soft gloss and a shadow on the ground, so the set looks like glossy
 * clay toys. Original artwork: no icon fonts, no third-party images.
 */
type Tone = "navy" | "sky" | "green" | "orange" | "white" | "red" | "yellow" | "purple";

// [top light, bottom, extrusion]
const TONE: Record<Tone, [string, string, string]> = {
  navy: ["#3d8fcc", "#0a4f7e", "#012a45"],
  sky: ["#9aeeff", "#12b4da", "#06789a"],
  green: ["#d6ef80", "#8cb431", "#5b7a1a"],
  orange: ["#ffe28f", "#f5a20c", "#b26c00"],
  white: ["#ffffff", "#dce8f2", "#9db3c7"],
  red: ["#ffa094", "#e5473c", "#9f2820"],
  yellow: ["#fff59a", "#f6d31d", "#ad9200"],
  purple: ["#c9b6ff", "#7b5be6", "#4a33a3"],
};

interface Part {
  d: string;
  tone: Tone;
  t?: string;
}

/* ---- small path helpers ---- */
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const circ = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const star = (cx: number, cy: number, R: number, r: number, n = 5) => {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI / n) * i - Math.PI / 2;
    const rad = i % 2 ? r : R;
    d += `${i ? "L" : "M"}${(cx + rad * Math.cos(a)).toFixed(2)} ${(cy + rad * Math.sin(a)).toFixed(2)}`;
  }
  return d + "z";
};

interface Design {
  parts: Part[];
  /** Flat details drawn on top (letters, eyes, ticks). */
  over?: ReactNode;
  /** Width of the ground shadow. */
  ground?: number;
}

const glyph = (text: string, color: string, size: number, y = 29) => (
  <text x="24" y={y} textAnchor="middle" fontFamily="'Atkinson Hyperlegible', Arial, sans-serif" fontWeight="800" fontSize={size} fill={color} letterSpacing="-0.5">
    {text}
  </text>
);
const tick = (color = "#ffffff", d = "M16.5 23l5.5 5.5 10-11") => <path d={d} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />;
const line = (d: string, color: string, w = 2.4) => <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />;
const tile = (accent: Tone): Part[] => [
  { d: rr(7, 6, 34, 32, 9), tone: "white" },
  { d: rr(7, 33, 34, 5, 2.5), tone: accent },
];

const DESIGNS = {
  /* ---- programming languages ---- */
  python: { parts: tile("green"), over: glyph("Py", "#5b7a1a", 17, 26) },
  c: { parts: tile("sky"), over: glyph("C", "#06789a", 22, 28) },
  cpp: { parts: tile("orange"), over: glyph("C++", "#b26c00", 14.5, 26) },
  javascript: { parts: tile("yellow"), over: glyph("JS", "#023152", 16.5, 26) },
  java: {
    parts: [
      { d: rr(8, 35, 30, 4, 2), tone: "navy" },
      { d: "M33 18h3.5a6 6 0 0 1 0 12H33v-3.6h3.5a2.4 2.4 0 0 0 0-4.8H33z", tone: "white" },
      { d: "M11 16h23v11a10 10 0 0 1-10 10h-3a10 10 0 0 1-10-10z", tone: "white" },
    ],
    over: (
      <>
        <path d={rr(12.5, 16.5, 20, 3.6, 1.8)} fill="#8a5428" />
        {line("M18 12c-2-2 2-3.5 0-6", "#f5a20c", 2.2)}
        {line("M24 12c-2-2 2-3.5 0-6", "#12b4da", 2.2)}
        {line("M30 12c-2-2 2-3.5 0-6", "#8cb431", 2.2)}
      </>
    ),
  },
  blocks: {
    parts: [
      { d: rr(7, 26, 16, 12, 3), tone: "green" },
      { d: rr(25, 26, 16, 12, 3), tone: "sky" },
      { d: rr(17.5, 8, 6, 4, 1.5), tone: "orange" },
      { d: rr(13, 11, 22, 13, 3.5), tone: "orange" },
      { d: rr(11, 24, 6, 3.5, 1.5), tone: "green" },
      { d: rr(29, 24, 6, 3.5, 1.5), tone: "sky" },
    ],
  },

  /* ---- interface ---- */
  medal: {
    parts: [
      { d: "M14 5h7l5 13h-7z", tone: "sky" },
      { d: "M34 5h-7l-5 13h7z", tone: "navy" },
      { d: circ(24, 27.5, 11.5), tone: "orange" },
    ],
    over: <path d={star(24, 27.5, 6.5, 2.8)} fill="#fff8de" opacity="0.95" />,
  },
  key: {
    parts: [
      { d: rr(22, 17.5, 20, 5.5, 2.75), tone: "orange" },
      { d: rr(33, 21, 4, 7, 1.6), tone: "orange" },
      { d: rr(38.5, 21, 3.5, 5.5, 1.4), tone: "orange" },
      { d: circ(15, 20, 10), tone: "orange" },
    ],
    over: <path d={circ(13, 18, 3.3)} fill="#b26c00" />,
  },
  sparkle: {
    parts: [
      { d: star(21, 23, 16, 4.6, 4), tone: "orange" },
      { d: star(37, 10, 6.5, 1.9, 4), tone: "sky" },
      { d: star(37, 33, 5, 1.5, 4), tone: "green" },
    ],
  },
  logout: {
    parts: [
      { d: rr(8, 6, 21, 33, 4), tone: "navy" },
      { d: "M25 20h9v-6l10 10-10 10v-6h-9z", tone: "green" },
    ],
    over: <path d={circ(23, 23.5, 1.9)} fill="#9aeeff" />,
  },
  gear: {
    parts: [
      ...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => ({ d: rr(20.5, 4.5, 7, 9, 2.2), tone: "sky" as Tone, t: `rotate(${a} 24 22.5)` })),
      { d: circ(24, 22.5, 13), tone: "sky" },
    ],
    over: <path d={circ(24, 22.5, 5)} fill="#06789a" />,
  },
  user: {
    parts: [
      { d: "M9 39a15 13.5 0 0 1 30 0z", tone: "navy" },
      { d: circ(24, 16, 8.5), tone: "navy" },
    ],
  },
  flag: {
    parts: [
      { d: "M14 7h23l-5.5 8 5.5 8H14z", tone: "green" },
      { d: rr(9, 4.5, 5, 36, 2.5), tone: "navy" },
    ],
  },
  quiz: {
    parts: [
      { d: "M15 30l-3 10 11-8z", tone: "sky" },
      { d: rr(6, 6, 36, 27, 10), tone: "sky" },
    ],
    over: glyph("?", "#ffffff", 22, 27),
  },
  robot: {
    parts: [
      { d: rr(22.8, 6, 2.4, 7, 1.2), tone: "navy" },
      { d: circ(24, 6.5, 3.4), tone: "orange" },
      { d: rr(4.5, 19, 5.5, 9, 2.2), tone: "orange" },
      { d: rr(38, 19, 5.5, 9, 2.2), tone: "orange" },
      { d: rr(8.5, 12, 31, 26, 9), tone: "sky" },
    ],
    over: (
      <>
        <path d={rr(13.5, 17.5, 21, 11, 5.5)} fill="#023152" />
        <path d={circ(19.5, 23, 2.4)} fill="#9aeeff" />
        <path d={circ(28.5, 23, 2.4)} fill="#9aeeff" />
        {line("M20 32.5q4 2.5 8 0", "#023152", 2)}
      </>
    ),
  },
  sheet: {
    parts: [{ d: rr(10, 5, 28, 34, 5), tone: "white" }],
    over: (
      <>
        <path d={rr(15, 12, 18, 3, 1.5)} fill="#12b4da" />
        <path d={rr(15, 18.5, 13, 3, 1.5)} fill="#8cb431" />
        <path d={rr(15, 25, 18, 3, 1.5)} fill="#f5a20c" />
        <path d={rr(15, 31.5, 10, 3, 1.5)} fill="#0a4f7e" />
      </>
    ),
  },
  certificate: {
    parts: [
      { d: rr(5, 8, 38, 25, 5), tone: "white" },
      { d: "M29.5 33l-2.5 8 4.5-2 2.5 4 2-8z", tone: "red" },
      { d: "M38.5 33l2.5 8-4.5-2-2.5 4-2-8z", tone: "red" },
      { d: circ(34, 30, 7.5), tone: "orange" },
    ],
    over: (
      <>
        <path d={rr(10, 14, 17, 3, 1.5)} fill="#0a4f7e" />
        <path d={rr(10, 20, 13, 3, 1.5)} fill="#12b4da" />
        <path d={star(34, 30, 3.8, 1.6)} fill="#fff8de" />
      </>
    ),
  },
  play: { parts: [{ d: circ(24, 22, 17), tone: "green" }], over: <path d="M20 13.5l12.5 8.5-12.5 8.5z" fill="#ffffff" strokeLinejoin="round" /> },
  folder: {
    parts: [
      { d: "M7 13a4 4 0 0 1 4-4h8.5l4 4H37a4 4 0 0 1 4 4v3H7z", tone: "orange" },
      { d: rr(7, 16.5, 34, 22, 4.5), tone: "orange" },
    ],
    over: <path d={rr(12, 22, 13, 3, 1.5)} fill="#fff3c9" opacity="0.9" />,
  },
  heart: { parts: [{ d: "M24 40C10.5 30.5 6 23.5 6 16.5a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 7-4.5 14-18 23.5z", tone: "red" }] },
  shield: { parts: [{ d: "M24 4.5l15.5 5V21c0 10-7 16.5-15.5 19.5C15.5 37.5 8.5 31 8.5 21V9.5z", tone: "green" }], over: tick() },
  noads: {
    parts: [
      { d: "M8 18h6.5L29 10v26l-14.5-8H8z", tone: "navy" },
      { d: rr(31, 20, 8, 5, 2.5), tone: "navy" },
    ],
    over: (
      <>
        <path d={circ(24, 23, 17)} fill="none" stroke="#e5473c" strokeWidth="3.6" />
        {line("M12 35L36 11", "#e5473c", 3.6)}
      </>
    ),
  },
  target: {
    parts: [{ d: circ(24, 23, 17), tone: "red" }],
    over: (
      <>
        <path d={circ(24, 23, 12)} fill="#ffffff" />
        <path d={circ(24, 23, 7.5)} fill="#e5473c" />
        <path d={circ(24, 23, 3)} fill="#ffffff" />
      </>
    ),
  },
  compass: {
    parts: [{ d: circ(24, 23, 17), tone: "sky" }],
    over: (
      <>
        <path d={circ(24, 23, 12.5)} fill="#ffffff" opacity="0.92" />
        <path d="M24 11.5l4.2 11.5h-8.4z" fill="#e5473c" />
        <path d="M24 34.5l-4.2-11.5h8.4z" fill="#0a4f7e" />
        <path d={circ(24, 23, 2)} fill="#ffffff" />
      </>
    ),
  },
  backpack: {
    parts: [
      { d: rr(10, 12, 28, 28, 9), tone: "orange" },
      { d: rr(14.5, 25, 19, 11, 4), tone: "navy" },
    ],
    over: (
      <>
        {line("M18 12.5V9a6 6 0 0 1 12 0v3.5", "#b26c00", 3)}
        <path d={rr(22, 27, 4, 3, 1.2)} fill="#f5a20c" />
      </>
    ),
  },
  facilitator: {
    parts: [
      { d: rr(21.8, 30, 4.4, 9, 2), tone: "navy" },
      { d: rr(13, 36.5, 22, 4, 2), tone: "navy" },
      { d: rr(5, 6, 38, 25, 4.5), tone: "white" },
    ],
    over: (
      <>
        {line("M11 24l7-7 5 4.5 9-9", "#8cb431", 3)}
        <path d={circ(36, 12, 2.6)} fill="#f5a20c" />
      </>
    ),
  },
  lock: {
    parts: [
      { d: "M14.5 22v-6a9.5 9.5 0 0 1 19 0v6h-4.6v-6a4.9 4.9 0 0 0-9.8 0v6z", tone: "white" },
      { d: rr(9.5, 20.5, 29, 19.5, 6), tone: "orange" },
    ],
    over: (
      <>
        <path d={circ(24, 28.5, 3)} fill="#7a4800" />
        <path d={rr(22.8, 29, 2.4, 6, 1.2)} fill="#7a4800" />
      </>
    ),
  },
  pencil: {
    parts: [
      { d: "M19.5 31h9l-4.5 9z", tone: "white", t: "rotate(40 24 24)" },
      { d: rr(19.5, 7, 9, 25, 2), tone: "orange", t: "rotate(40 24 24)" },
      { d: rr(19.5, 3.5, 9, 6, 2.5), tone: "sky", t: "rotate(40 24 24)" },
    ],
  },
  bug: {
    parts: [
      { d: circ(24, 13, 6), tone: "navy" },
      { d: rr(13, 15, 22, 25, 11), tone: "green" },
    ],
    over: (
      <>
        {line("M13.5 22l-6-3M13 29H6.5M14 35.5l-5.5 3.5M34.5 22l6-3M35 29h6.5M34 35.5l5.5 3.5", "#023152", 2.2)}
        {line("M24 17v22", "#5b7a1a", 1.8)}
        <path d={circ(19, 24, 2)} fill="#023152" opacity="0.7" />
        <path d={circ(29, 30, 2)} fill="#023152" opacity="0.7" />
      </>
    ),
  },
  star: { parts: [{ d: star(24, 23, 18, 8), tone: "orange" }] },
  check: { parts: [{ d: circ(24, 22, 17), tone: "green" }], over: tick("#ffffff", "M16 22.5l5.5 5.5 10.5-11") },
  rocket: {
    parts: [
      { d: "M14 30l-5 6 9-1z", tone: "orange" },
      { d: "M34 30l5 6-9-1z", tone: "orange" },
      { d: "M24 4c7 5 10 13 8.5 26h-17C14 17 17 9 24 4z", tone: "white" },
    ],
    over: (
      <>
        <path d={circ(24, 17, 4.2)} fill="#12b4da" />
        <path d="M19.5 31.5h9l-4.5 9z" fill="#f5a20c" />
      </>
    ),
  },
} satisfies Record<string, Design>;

export type IconName = keyof typeof DESIGNS;

export default function Icon({ name, size = 24, className, label }: { name: IconName; size?: number; className?: string; label?: string }) {
  const uid = useId().replace(/:/g, "");
  const design: Design = DESIGNS[name];
  const tones = [...new Set(design.parts.map((p) => p.tone))];
  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={`inline-block shrink-0 align-middle ${className ?? ""}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <defs>
        {tones.map((t) => (
          <linearGradient key={t} id={`${uid}${t}`} x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor={TONE[t][0]} />
            <stop offset="1" stopColor={TONE[t][1]} />
          </linearGradient>
        ))}
        <linearGradient id={`${uid}gloss`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0.08" />
          <stop offset="0.46" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <filter id={`${uid}blur`} x="-20%" y="-100%" width="140%" height="300%">
          <feGaussianBlur stdDeviation="1.3" />
        </filter>
      </defs>
      <ellipse cx="24" cy="44.2" rx={design.ground ?? 15} ry="2.4" fill="#012a45" opacity="0.2" filter={`url(#${uid}blur)`} />
      <g transform="translate(0 2.4)">
        {design.parts.map((p, i) => (
          <path key={i} d={p.d} transform={p.t} fill={TONE[p.tone][2]} />
        ))}
      </g>
      {design.parts.map((p, i) => (
        <g key={i} transform={p.t}>
          <path d={p.d} fill={`url(#${uid}${p.tone})`} />
          <path d={p.d} fill={`url(#${uid}gloss)`} />
        </g>
      ))}
      {design.over}
    </svg>
  );
}

/** The icon for a programming language (or Blocks). */
export function LangIcon({ id, size = 24, className }: { id: "python" | "c" | "cpp" | "java" | "javascript" | "blocks"; size?: number; className?: string }) {
  return <Icon name={id} size={size} className={className} />;
}

/** Every icon, for the icon test page and unit tests. */
export const ICON_NAMES = Object.keys(DESIGNS) as IconName[];
