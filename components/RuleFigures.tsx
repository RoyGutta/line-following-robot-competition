/** Drawings for the rules. They show only what the rules say, and the text next to them says all of it, so screen readers skip them. */

/** 200 units are one meter: the fabric is 7 by 2 meters and the line is 2 inches wide. The curves are made up. */
const LANE = "M70 100 H250 C370 100 380 42 500 42 S630 158 750 158 S880 52 1000 52 S1110 100 1190 100 H1330";

function Racer({ body, name }: { body: string; name: string }) {
  return (
    <g className={`racer ${name}`}>
      <rect x="-26" y="-27" width="20" height="9" rx="4" fill="#4a5078" /><rect x="-26" y="18" width="20" height="9" rx="4" fill="#4a5078" />
      <rect x="-32" y="-19" width="46" height="38" rx="9" fill={body} /><rect x="-22" y="-9" width="22" height="18" rx="4" fill="#fff" opacity="0.35" />
      <rect x="20" y="-23" width="9" height="46" rx="4" fill="#0b2a8f" /><path d="M12 -8h10M12 8h10" stroke="#0b2a8f" strokeWidth="4" />
    </g>
  );
}

export function TrackFigure() {
  return (
    <figure className="track-figure">
      <svg viewBox="-4 -4 1408 408" aria-hidden="true">
        <defs><pattern id="checks" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#fff" /><path d="M0 0h10v10H0zM10 10h10v10H10z" fill="#090a14" /></pattern></defs>
        <rect className="track-fabric" width="1400" height="400" rx="12" />
        <path d="M0 200H1400" stroke="#c3c8dd" strokeWidth="3" strokeDasharray="14 12" />
        {[0, 200].map((y) => <g key={y} transform={`translate(0 ${y})`}><path className="track-lane" d={LANE} /><path d="M70 30V170" stroke="#6a45d6" strokeWidth="8" /><rect x="1320" y="30" width="20" height="140" fill="url(#checks)" stroke="#090a14" strokeWidth="2" /></g>)}
        <Racer name="racer-a" body="#6a45d6" /><g transform="translate(0 200)"><Racer name="racer-b" body="#1597a8" /></g>
      </svg>
      <div className="track-size" aria-hidden="true"><span>7 meters</span></div>
      <figcaption>Two tracks, side by side on one piece of fabric. The size and the line are drawn to scale. The curves and the robots are only examples.</figcaption>
    </figure>
  );
}

export function RobotFigure() {
  return (
    <div className="robot-figure" aria-hidden="true">
      <svg viewBox="0 0 440 470">
        <path d="M220 0V470" stroke="#090a14" strokeWidth="30" />
        <rect x="70" y="236" width="42" height="120" rx="14" fill="#4a5078" /><rect x="328" y="236" width="42" height="120" rx="14" fill="#4a5078" />
        <path d="M170 128v70M270 128v70" stroke="#8d93b8" strokeWidth="14" />
        <rect x="104" y="192" width="232" height="206" rx="30" fill="#4b2f86" />
        <rect x="140" y="226" width="160" height="70" rx="12" fill="#1f6fd0" /><path d="M156 242h52M156 260h84M156 278h36" stroke="#bfe0ff" strokeWidth="6" strokeLinecap="round" /><circle cx="274" cy="261" r="11" fill="#7fe3ee" />
        <rect x="156" y="318" width="118" height="54" rx="9" fill="#f3f5ff" /><rect x="274" y="333" width="10" height="24" rx="3" fill="#f3f5ff" />
        <path d="M186 345h16M194 337v16M232 345h16" stroke="#04124d" strokeWidth="5" strokeLinecap="round" />
        <rect x="52" y="88" width="336" height="46" rx="14" fill="#0b2a8f" />
        {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={76 + i * 32} cy="111" r="10" fill={i === 4 || i === 5 ? "#7fe3ee" : "#050a26"} stroke="#5f7be0" strokeWidth="2" />)}
      </svg>
      <p className="call call-sensors">10 sensors at most</p>
      <p className="call call-brain">No driver, no remote</p>
      <p className="call call-battery">No lithium-ion</p>
    </div>
  );
}

const ink = { stroke: "#090a14", strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
/** Eight places, joined two by two. */
const BRACKET = [[8, 14], [4, 28], [2, 56]].map(([n, gap], round) => Array.from({ length: n! / 2 }, (_, i) => {
  const x = 40 + round * 34, top = 65 + (i * 2 - (n! - 1) / 2) * gap!;
  return `M${x} ${top}h22v${gap}h-22M${x + 22} ${top + gap! / 2}h12`;
}).join("")).join("");
export type DayStep = "practice" | "runs" | "knockout" | "awards";
export function DayFigure({ step }: { step: DayStep }) {
  return (
    <svg viewBox="0 0 240 130" aria-hidden="true">
      {step === "practice" && <><circle cx="120" cy="70" r="42" {...ink} /><path d="M120 28V18M108 14h24M120 70V44" {...ink} /><path d="M120 70V34A36 36 0 0 1 151 88Z" fill="#6a45d6" opacity="0.85" /></>}
      {step === "runs" && <>{[[34, 176], [65, 128], [96, 152]].map(([y, w]) => <rect key={y} x="32" y={y! - 9} width={w} height="18" rx="9" fill={w === 128 ? "#6a45d6" : "#b8bdd6"} />)}<path d="M176 65l8 9 16-18" {...ink} stroke="#6a45d6" /></>}
      {step === "knockout" && <><path d={BRACKET} {...ink} strokeWidth={4} /><circle cx="176" cy="65" r="15" fill="#6a45d6" /></>}
      {step === "awards" && <><path d="M58 112V60h56v52M126 112V80h56v32M44 112h152" {...ink} /><circle cx="86" cy="36" r="13" fill="#6a45d6" /><circle cx="154" cy="58" r="11" fill="#1597a8" /></>}
    </svg>
  );
}
