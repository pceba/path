import type { ReactNode } from "react";
import styles from "./scene.module.css";

/**
 * Page illustrations (v9): one small scene per tool or section, for `PageHeader`'s aside and the
 * overview cards. Every scene is a sheet of the same map: a tinted ground with contour lines, a few
 * paper pieces that look like the real screen, and one lit stop. Flat shapes, tokens only, no
 * people or logos. Decorative (`aria-hidden`): the page title carries the meaning.
 */
export const SCENE_KINDS = [
  "offers",
  "companies",
  "calendar",
  "tracker",
  "fit",
  "events",
  "alerts",
  "prep",
  "exercises",
  "questions",
  "practice",
  "study",
  "cv",
  "resources",
  "community",
  "diagnostic",
  "newsletter",
  "start",
  "editorial",
  "contribute",
  "university",
  "challenge",
] as const;
export type SceneKind = (typeof SCENE_KINDS)[number];

/** Scenes on the sage ground; the rest sit on the teal tint, so neighbours do not all match. */
const SAGE = new Set<SceneKind>([
  "calendar",
  "study",
  "community",
  "resources",
  "start",
  "events",
  "university",
]);

const c = styles;

/** A sheet of paper with a soft drop, the base of every foreground piece. */
const Paper = (p: { x: number; y: number; w: number; h: number; r?: number }) => (
  <>
    <rect x={p.x + 2} y={p.y + 5} width={p.w} height={p.h} rx={p.r ?? 10} className={c.shade} />
    <rect x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r ?? 10} className={c.paper} />
  </>
);
/** A line of "text". */
const Bar = (p: { x: number; y: number; w: number; h?: number; k?: string }) => (
  <rect
    x={p.x}
    y={p.y}
    width={p.w}
    height={p.h ?? 6}
    rx={(p.h ?? 6) / 2}
    className={p.k ?? c.soft}
  />
);
const Dot = (p: { x: number; y: number; r: number; k?: string }) => (
  <circle cx={p.x} cy={p.y} r={p.r} className={p.k ?? c.accent} />
);
const Tick = (p: { x: number; y: number; k?: string }) => (
  <path d={`M${p.x - 4} ${p.y}l3 3.5 6-7`} className={p.k ?? c.tick} />
);

function Offers() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${i * 14} ${i * 58})`}>
          <Paper x={62} y={26} w={232} h={48} />
          <rect
            x={74}
            y={37}
            width={26}
            height={26}
            rx={7}
            className={[c.accent, c.ink, c.support][i]}
          />
          <Bar x={112} y={40} w={92 - i * 12} h={7} k={c.inkBar} />
          <Bar x={112} y={54} w={64 + i * 10} />
          <rect x={240} y={42} width={42} height={16} rx={8} className={c.tint} />
          <Bar x={249} y={47} w={24} k={c.accent} />
        </g>
      ))}
    </>
  );
}

function Companies() {
  const windows = (x: number, y: number, cols: number, rows: number, k: string) =>
    Array.from({ length: cols * rows }, (_, i) => (
      <rect
        key={i}
        x={x + (i % cols) * 14}
        y={y + Math.floor(i / cols) * 16}
        width={7}
        height={8}
        rx={1.5}
        className={i % 5 === 3 ? c.support : k}
      />
    ));
  return (
    <>
      <path d="M40 190H346" className={c.stroke} />
      <Paper x={70} y={92} w={58} h={98} r={6} />
      {windows(81, 104, 3, 5, c.soft ?? "")}
      <rect x={136} y={44} width={68} height={146} rx={6} className={c.accent} />
      {windows(149, 58, 3, 7, c.onAccent ?? "")}
      <Paper x={212} y={74} w={50} h={116} r={6} />
      {windows(224, 88, 2, 6, c.soft ?? "")}
      <rect x={270} y={118} width={60} height={72} rx={6} className={c.ink} />
      {windows(281, 130, 3, 3, c.onAccent ?? "")}
      <path d="M170 44V22" className={c.stroke} />
      <path d="M170 22h22l-5 6 5 6h-22z" className={c.support} />
    </>
  );
}

function Calendar() {
  const lit = new Map<number, string | undefined>([
    [9, c.accent],
    [10, c.tint],
    [11, c.tint],
    [17, c.support],
    [23, c.ink],
  ]);
  return (
    <>
      <Paper x={84} y={28} w={216} h={170} />
      <path d="M84 38a10 10 0 0 1 10-10h196a10 10 0 0 1 10 10v20H84z" className={c.accent} />
      <Bar x={98} y={40} w={64} h={7} k={c.onAccent} />
      <Dot x={270} y={43} r={3} k={c.onAccent} />
      <Dot x={282} y={43} r={3} k={c.onAccent} />
      {Array.from({ length: 28 }, (_, i) => (
        <rect
          key={i}
          x={97 + (i % 7) * 28}
          y={70 + Math.floor(i / 7) * 31}
          width={21}
          height={22}
          rx={5}
          className={lit.get(i) ?? c.faint}
        />
      ))}
      <Tick x={164} y={112} k={c.tickOn} />
    </>
  );
}

function Tracker() {
  const col = (x: number, cards: (string | undefined)[], k: string | undefined) => (
    <g key={x}>
      <rect x={x} y={30} width={84} height={164} rx={10} className={c.column} />
      <Dot x={x + 14} y={44} r={3.5} k={k} />
      <Bar x={x + 24} y={41} w={34} />
      {cards.map((kk, i) => (
        <g key={i}>
          <Paper x={x + 8} y={56 + i * 46} w={68} h={38} r={7} />
          <rect x={x + 15} y={63 + i * 46} width={12} height={12} rx={3.5} className={kk} />
          <Bar x={x + 32} y={66 + i * 46} w={34} h={5} k={c.inkBar} />
          <Bar x={x + 15} y={81 + i * 46} w={44} h={5} />
        </g>
      ))}
    </g>
  );
  return (
    <>
      {col(54, [c.ink, c.support, c.accent], c.mutedDot)}
      {col(150, [c.accent, c.ink], c.accent)}
      {col(246, [c.support], c.support)}
    </>
  );
}

function Fit() {
  return (
    <>
      <circle cx={246} cy={112} r={78} className={c.ring} />
      <circle cx={246} cy={112} r={54} className={c.ring} />
      <circle cx={246} cy={112} r={30} className={c.tint} />
      <path d="M246 62l42 30-14 54-48 6-26-46z" className={c.radar} />
      <Dot x={246} y={62} r={4.5} />
      <Dot x={288} y={92} r={4.5} />
      <Dot x={274} y={146} r={4.5} />
      <Dot x={226} y={152} r={4.5} />
      <Dot x={200} y={106} r={4.5} />
      <Paper x={52} y={40} w={104} h={144} />
      <Dot x={74} y={64} r={10} k={c.support} />
      <Bar x={90} y={56} w={48} h={7} k={c.inkBar} />
      <Bar x={90} y={69} w={34} />
      {[92, 106, 120, 142, 156].map((y, i) => (
        <Bar key={y} x={64} y={y} w={[78, 64, 72, 58, 70][i]!} k={i === 1 ? c.tintBar : c.soft} />
      ))}
      <path d="M160 112h22" className={c.dash} />
    </>
  );
}

function Events() {
  return (
    <>
      <g transform="rotate(-5 190 110)">
        <Paper x={70} y={58} w={244} h={104} />
        <path d="M70 68a10 10 0 0 1 10-10h54v104H80a10 10 0 0 1-10-10z" className={c.accent} />
        <Bar x={86} y={76} w={32} h={6} k={c.onAccent} />
        <rect x={86} y={92} width={32} height={34} rx={6} className={c.support} />
        <Bar x={86} y={138} w={32} h={6} k={c.onAccent} />
        <path d="M134 62v96" className={c.dash} />
        <Bar x={152} y={78} w={112} h={8} k={c.inkBar} />
        <Bar x={152} y={96} w={82} />
        <Bar x={152} y={110} w={96} />
        <rect x={152} y={130} width={56} height={18} rx={9} className={c.tint} />
        <Bar x={164} y={136} w={32} k={c.accent} />
      </g>
      <path d="M306 78c10-10 15-18 15-25a15 15 0 1 0-30 0c0 7 5 15 15 25z" className={c.ink} />
      <Dot x={306} y={52} r={5.5} k={c.onAccent} />
    </>
  );
}

function Alerts() {
  return (
    <>
      <Paper x={84} y={62} w={196} h={124} />
      <path d="M86 70l96 62 96-62" className={c.stroke} />
      <path d="M86 180l62-56M278 180l-62-56" className={c.hair} />
      <circle cx={280} cy={62} r={34} className={c.accent} />
      <path d="M267 70v-9a13 13 0 0 1 26 0v9l4 5h-34zM276 80h8" className={c.onAccentLine} />
      <Dot x={302} y={38} r={9} k={c.support} />
    </>
  );
}

function Prep() {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <Paper x={58 + i * 68} y={146 - i * 30} w={64} h={48 + i * 30} r={7} />
          <Bar x={70 + i * 68} y={160 - i * 30} w={34} h={6} k={i === 3 ? c.accent : c.inkBar} />
          <Bar x={70 + i * 68} y={173 - i * 30} w={24} />
        </g>
      ))}
      <path d="M90 134l68-30 68-30 68-30" className={c.dash} />
      <Dot x={90} y={134} r={5} k={c.stop} />
      <Dot x={158} y={104} r={5} k={c.stop} />
      <Dot x={226} y={74} r={5} k={c.stop} />
      <Dot x={294} y={44} r={9} />
      <Tick x={293} y={44} k={c.tickOn} />
    </>
  );
}

function Exercises() {
  return (
    <>
      <Paper x={56} y={34} w={164} h={156} />
      <path d="M76 52v116h128" className={c.stroke} />
      {[62, 88, 50, 104].map((h, i) => (
        <rect
          key={i}
          x={88 + i * 29}
          y={168 - h}
          width={18}
          height={h}
          rx={3}
          className={[c.soft, c.accent, c.soft, c.ink][i]}
        />
      ))}
      <Paper x={232} y={64} w={98} h={126} />
      <rect x={244} y={76} width={74} height={24} rx={5} className={c.tint} />
      <Bar x={282} y={85} w={28} k={c.accent} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect
          key={i}
          x={244 + (i % 3) * 26}
          y={110 + Math.floor(i / 3) * 24}
          width={22}
          height={18}
          rx={5}
          className={i === 8 ? c.support : c.faint}
        />
      ))}
    </>
  );
}

function Questions() {
  return (
    <>
      <Paper x={56} y={34} w={196} h={64} />
      <path d="M84 96v18l18-18z" className={c.paper} />
      <text x={78} y={78} className={c.glyph}>
        ?
      </text>
      <Bar x={108} y={54} w={120} h={7} k={c.inkBar} />
      <Bar x={108} y={70} w={84} />
      <Paper x={130} y={122} w={200} h={70} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Dot x={148} y={138 + i * 19} r={6.5} k={i < 2 ? c.accent : c.faint} />
          {i < 2 ? <Tick x={147.5} y={138 + i * 19} k={c.tickOnSmall} /> : null}
          <Bar x={164} y={135 + i * 19} w={[132, 108, 90][i]!} />
        </g>
      ))}
    </>
  );
}

function Practice() {
  return (
    <>
      <Paper x={58} y={36} w={182} h={56} />
      <Dot x={80} y={64} r={11} />
      <Bar x={100} y={54} w={118} h={7} k={c.inkBar} />
      <Bar x={100} y={69} w={82} />
      <rect x={138} y={106} width={188} height={56} rx={10} className={c.accent} />
      {[10, 22, 14, 30, 18, 34, 22, 12, 26, 16, 30, 20, 10].map((h, i) => (
        <rect
          key={i}
          x={154 + i * 12.5}
          y={134 - h / 2}
          width={5}
          height={h}
          rx={2.5}
          className={c.onAccent}
        />
      ))}
      <rect x={58} y={176} width={92} height={18} rx={9} className={c.support} />
      <rect x={160} y={176} width={62} height={18} rx={9} className={c.faint} />
    </>
  );
}

function Study() {
  return (
    <>
      <Paper x={58} y={42} w={128} h={142} />
      <circle cx={122} cy={100} r={34} className={c.track} />
      <circle cx={122} cy={100} r={34} className={c.progress} pathLength={100} />
      <Bar x={100} y={154} w={44} h={7} k={c.inkBar} />
      <Bar x={92} y={168} w={60} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Paper x={200} y={42 + i * 50} w={130} h={42} r={8} />
          <rect
            x={212}
            y={55 + i * 50}
            width={16}
            height={16}
            rx={4.5}
            className={i < 2 ? c.accent : c.faint}
          />
          {i < 2 ? <Tick x={219.5} y={63 + i * 50} k={c.tickOnSmall} /> : null}
          <Bar x={238} y={55 + i * 50} w={74 - i * 14} h={6} k={c.inkBar} />
          <Bar x={238} y={67 + i * 50} w={50 + i * 10} h={5} />
        </g>
      ))}
    </>
  );
}

function Cv() {
  return (
    <>
      <g transform="rotate(-4 150 112)">
        <Paper x={76} y={26} w={130} h={172} />
        <Dot x={100} y={52} r={12} k={c.support} />
        <Bar x={120} y={44} w={62} h={7} k={c.inkBar} />
        <Bar x={120} y={57} w={44} />
        <Bar x={90} y={82} w={40} h={6} k={c.accent} />
        {[96, 108, 120].map((y, i) => (
          <Bar key={y} x={90} y={y} w={[100, 84, 94][i]!} />
        ))}
        <Bar x={90} y={140} w={48} h={6} k={c.accent} />
        {[154, 166].map((y, i) => (
          <Bar key={y} x={90} y={y} w={[92, 72][i]!} />
        ))}
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <Paper x={226} y={52 + i * 44} w={106} h={34} r={8} />
          <Dot x={244} y={69 + i * 44} r={7.5} k={i === 1 ? c.support : c.accent} />
          <Tick x={243.5} y={69 + i * 44} k={i === 1 ? c.tickInk : c.tickOnSmall} />
          <Bar x={260} y={66 + i * 44} w={[58, 46, 54][i]!} />
        </g>
      ))}
    </>
  );
}

function Resources() {
  const books: [number, number, number, string | undefined][] = [
    [70, 26, 112, c.accent],
    [100, 20, 98, c.support],
    [124, 30, 124, c.ink],
    [158, 18, 90, c.paper],
    [180, 26, 106, c.accentSoftSolid],
  ];
  return (
    <>
      <path d="M52 188H332" className={c.stroke} />
      {books.map(([x, w, h, k], i) => (
        <g key={i}>
          <rect x={x} y={188 - h} width={w} height={h} rx={3} className={k} />
          <rect
            x={x + 5}
            y={200 - h}
            width={w - 10}
            height={5}
            rx={2}
            className={
              k === c.paper || k === c.support || k === c.accentSoftSolid ? c.inkBar : c.onAccent
            }
          />
        </g>
      ))}
      <g transform="rotate(14 232 188)">
        <rect x={218} y={84} width={24} height={104} rx={3} className={c.ink} />
        <rect x={223} y={96} width={14} height={5} rx={2} className={c.onAccent} />
      </g>
      <Paper x={262} y={126} w={60} h={62} r={6} />
      <path d="M274 146h36M274 156h28M274 166h32" className={c.hair} />
      <Dot x={292} y={104} r={11} k={c.support} />
      <path d="M292 115v11" className={c.stroke} />
    </>
  );
}

function Community() {
  const people: [number, number, number, string | undefined][] = [
    [192, 108, 30, c.accent],
    [98, 74, 22, c.ink],
    [290, 70, 22, c.support],
    [110, 166, 20, c.support],
    [282, 164, 20, c.ink],
  ];
  return (
    <>
      <path d="M192 108L98 74M192 108l98-38M192 108l-82 58M192 108l90 56" className={c.dash} />
      {people.map(([x, y, r, k], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r + 5} className={c.paper} />
          <circle cx={x} cy={y} r={r} className={k} />
          <circle
            cx={x}
            cy={y - r * 0.22}
            r={r * 0.32}
            className={k === c.support ? c.inkBar : c.onAccent}
          />
          <path
            d={`M${x - r * 0.58} ${y + r * 0.62}a${r * 0.58} ${r * 0.5} 0 0 1 ${r * 1.16} 0z`}
            className={k === c.support ? c.inkBar : c.onAccent}
          />
        </g>
      ))}
    </>
  );
}

function Diagnostic() {
  return (
    <>
      <circle cx={192} cy={112} r={80} className={c.paper} />
      <circle cx={192} cy={112} r={64} className={c.ring} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4;
        const p = (r: number) =>
          `${(192 + r * Math.sin(a)).toFixed(1)} ${(112 - r * Math.cos(a)).toFixed(1)}`;
        return <path key={i} d={`M${p(60)}L${p(68)}`} className={c.stroke} />;
      })}
      <path d="M232 72L206 126 152 152 178 98z" className={c.accent} />
      <path d="M152 152l26-54 28 28z" className={c.support} />
      <Dot x={192} y={112} r={6} k={c.onAccent} />
      <Dot x={192} y={26} r={6} k={c.ink} />
    </>
  );
}

function Newsletter() {
  return (
    <>
      <g transform="rotate(4 192 112)">
        <Paper x={96} y={26} w={184} h={174} />
        <Bar x={114} y={44} w={92} h={11} k={c.inkBar} />
        <Bar x={222} y={47} w={40} h={5} k={c.accent} />
        <path d="M114 66h148" className={c.stroke} />
        <rect x={114} y={78} width={70} height={54} rx={5} className={c.accent} />
        <path
          d="M114 120l20-18 16 12 18-22 16 16v19a5 5 0 0 1-5 5h-60a5 5 0 0 1-5-5z"
          className={c.support}
        />
        {[80, 92, 104, 116].map((y, i) => (
          <Bar key={y} x={196} y={y} w={[66, 56, 62, 40][i]!} />
        ))}
        {[146, 158, 170].map((y, i) => (
          <Bar key={y} x={114} y={y} w={[148, 134, 96][i]!} />
        ))}
      </g>
    </>
  );
}

function Start() {
  return (
    <>
      <path d="M192 204V150" className={c.road} />
      <path d="M192 154C192 112 100 128 92 66" className={c.road} />
      <path d="M192 154C192 112 284 128 292 66" className={c.road} />
      <path d="M192 154V56" className={c.road} />
      <path
        d="M192 204V150M192 154C192 112 100 128 92 66M192 154C192 112 284 128 292 66M192 154V56"
        className={c.roadDash}
      />
      {(
        [
          [92, 54, c.ink],
          [192, 44, c.accent],
          [292, 54, c.support],
        ] as const
      ).map(([x, y, k], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={22} className={c.paper} />
          <circle cx={x} cy={y} r={14} className={k} />
        </g>
      ))}
      <Tick x={191} y={44} k={c.tickOn} />
      <Dot x={192} y={154} r={8} k={c.stop} />
    </>
  );
}

function Editorial() {
  return (
    <>
      <Paper x={70} y={28} w={150} h={168} />
      <Bar x={86} y={46} w={86} h={8} k={c.inkBar} />
      {[66, 78, 90, 110, 122, 134, 154, 166].map((y, i) => (
        <Bar
          key={y}
          x={86}
          y={y}
          w={[116, 102, 110, 96, 116, 70, 112, 84][i]!}
          k={i === 4 ? c.tintBar : c.soft}
        />
      ))}
      <Paper x={236} y={56} w={92} h={44} r={8} />
      <text x={248} y={85} className={c.cite}>
        [1]
      </text>
      <Bar x={274} y={70} w={40} h={5} />
      <Bar x={274} y={81} w={30} h={5} />
      <path d="M204 125c16 0 14-46 30-46" className={c.dash} />
      <circle cx={282} cy={148} r={28} className={c.accent} />
      <path d="M270 149l8 8 16-18" className={c.onAccentLine} />
    </>
  );
}

function Contribute() {
  return (
    <>
      <Paper x={72} y={34} w={170} h={156} />
      <Bar x={90} y={54} w={92} h={8} k={c.inkBar} />
      {[76, 90, 104, 128, 142].map((y, i) => (
        <Bar key={y} x={90} y={y} w={[132, 118, 126, 60, 44][i]!} k={i > 2 ? c.tintBar : c.soft} />
      ))}
      <g transform="rotate(40 250 120)">
        <rect x={238} y={44} width={24} height={98} rx={3} className={c.accent} />
        <rect x={238} y={36} width={24} height={16} rx={4} className={c.ink} />
        <path d="M238 142h24l-12 24z" className={c.support} />
        <path d="M246 158h8l-4 8z" className={c.ink} />
      </g>
    </>
  );
}

/** A campus: the main building with its columns, and a row of books in front. */
function University() {
  return (
    <>
      <path d="M40 186H344" className={c.stroke} />
      <Paper x={60} y={112} w={76} h={74} r={6} />
      <Paper x={248} y={112} w={76} h={74} r={6} />
      {[74, 102, 262, 290].map((x) => (
        <rect key={x} x={x} y={128} width={16} height={22} rx={4} className={c.soft} />
      ))}
      <rect x={124} y={88} width={136} height={98} rx={6} className={c.accent} />
      <path d="M112 90L192 42l80 48z" className={c.ink} />
      <Dot x={192} y={72} r={9} k={c.support} />
      {[136, 162, 206, 232].map((x) => (
        <rect key={x} x={x} y={102} width={14} height={70} rx={4} className={c.onAccent} />
      ))}
      <rect x={182} y={128} width={20} height={58} rx={4} className={c.support} />
      <rect x={116} y={176} width={152} height={12} rx={4} className={c.paper} />
      <path d="M192 42V20" className={c.stroke} />
      <path d="M192 20h24l-6 7 6 7h-24z" className={c.support} />
    </>
  );
}

/** A case challenge: three steps of a podium and the cup on the middle one. */
function Challenge() {
  return (
    <>
      <path d="M52 192H332" className={c.stroke} />
      <Paper x={84} y={140} w={70} h={52} r={8} />
      <rect x={157} y={110} width={70} height={82} rx={8} className={c.accent} />
      <Paper x={230} y={154} w={70} h={38} r={8} />
      <Bar x={104} y={160} w={30} />
      <Bar x={250} y={170} w={30} />
      <Bar x={174} y={132} w={36} h={7} k={c.onAccent} />
      <Bar x={180} y={148} w={24} h={6} k={c.onAccent} />
      <path d="M170 34h44v20a22 22 0 0 1-44 0z" className={c.support} />
      <path d="M170 40h-12a14 14 0 0 0 14 18M214 40h12a14 14 0 0 1-14 18" className={c.stroke} />
      <rect x={188} y={74} width={8} height={18} rx={3} className={c.ink} />
      <rect x={174} y={92} width={36} height={12} rx={4} className={c.ink} />
      <Dot x={119} y={116} r={12} k={c.ink} />
      <Dot x={265} y={130} r={12} k={c.support} />
      <Tick x={192} y={49} k={c.tickInk} />
      <Dot x={82} y={62} r={4} />
      <Dot x={304} y={74} r={4} k={c.ink} />
      <Dot x={286} y={40} r={3} k={c.support} />
    </>
  );
}

const SCENES: Record<SceneKind, () => ReactNode> = {
  offers: Offers,
  companies: Companies,
  calendar: Calendar,
  tracker: Tracker,
  fit: Fit,
  events: Events,
  alerts: Alerts,
  prep: Prep,
  exercises: Exercises,
  questions: Questions,
  practice: Practice,
  study: Study,
  cv: Cv,
  resources: Resources,
  community: Community,
  diagnostic: Diagnostic,
  newsletter: Newsletter,
  start: Start,
  editorial: Editorial,
  contribute: Contribute,
  university: University,
  challenge: Challenge,
};

/** Contour lines of the map under every scene, cropped by the frame. */
const CONTOURS = [
  "M-10 60C40 20 92 44 120 12S210-30 240-20",
  "M-10 92C52 44 112 74 150 30S250-10 280-20",
  "M-10 126C66 70 132 104 180 50S300 14 330-20",
  "M150 240C180 190 250 214 288 168s60-24 110-60",
  "M196 240c30-34 74-20 108-54s50-14 94-44",
  "M244 240c26-22 54-12 82-34s36-10 72-28",
];

export function Scene({ kind, className }: { kind: SceneKind; className?: string }) {
  const Draw = SCENES[kind];
  return (
    <svg
      viewBox="0 0 384 224"
      aria-hidden="true"
      focusable="false"
      data-scene={kind}
      className={[c.scene, SAGE.has(kind) ? c.sage : c.teal, className].filter(Boolean).join(" ")}
    >
      <rect width="384" height="224" className={c.ground} />
      <g className={c.contour}>
        {CONTOURS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <Draw />
    </svg>
  );
}
