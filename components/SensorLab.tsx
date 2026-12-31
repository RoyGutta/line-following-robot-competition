"use client";

import { useId, useState } from "react";
import { linePosition, SENSOR_OFFSETS, sensorReading } from "@/lib/line-follower.ts";

/** Move the robot across the line and see what its sensors read and how it steers. Same rules as the 3D robot. */
export function SensorLab() {
  const id = useId();
  const [side, setSide] = useState(-0.22); // robot's position: negative is left of the line
  const readings = SENSOR_OFFSETS.map((offset) => sensorReading(Math.abs(-side + offset)));
  const position = linePosition(readings);
  const turn = position === null ? 0 : Math.max(-1, Math.min(1, position / 0.34));
  const left = position === null ? 0 : Math.round(100 * Math.min(1, 1 - turn * 0.9));
  const right = position === null ? 0 : Math.round(100 * Math.min(1, 1 + turn * 0.9));
  const decision =
    position === null ? "No sensor sees the line. Time to search for it."
    : Math.abs(turn) < 0.12 ? "The line is in the middle. Drive straight."
    : turn > 0 ? "The line is to the left. Slow the left wheel to turn left."
    : "The line is to the right. Slow the right wheel to turn right.";
  const x = 300 + side * 420;

  return (
    <figure className="lab">
      <svg viewBox="0 0 600 330" role="img" aria-label={`Top view of a robot over a line. ${decision}`}>
        <rect width="600" height="330" fill="#eef0f7" />
        <rect x="264" width="72" height="330" fill="#090a14" />
        <g style={{ transform: `translateX(${x}px)` }} className="lab-robot">
          <rect x="-121" y="196" width="34" height="86" rx="9" fill="#0b1033" />
          <rect x="87" y="196" width="34" height="86" rx="9" fill="#0b1033" />
          <rect x="-86" y="152" width="172" height="166" rx="22" fill="#4b2e83" />
          <rect x="-52" y="204" width="104" height="82" rx="6" fill="#4a5cf0" />
          <path d="M-60 152V112M60 152V112" stroke="#8d93b8" strokeWidth="10" />
          <rect x="-178" y="68" width="356" height="46" rx="10" fill="#1b2ba0" />
          {SENSOR_OFFSETS.map((offset, i) => (
            <g key={offset} transform={`translate(${-offset * 420} 91)`}>
              <circle r="17" fill="#0b1033" />
              <circle r="12" fill="#7fe3ee" opacity={0.12 + readings[i]! * 0.88} />
            </g>
          ))}
          <path d="M-18 40 0 20 18 40" fill="none" stroke="#7b4dff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
      <figcaption>
        <label htmlFor={id}>Slide the robot across the line</label>
        <input id={id} type="range" min={-0.6} max={0.6} step={0.01} value={side} onChange={(e) => setSide(Number(e.target.value))} aria-valuetext={decision} />
        <p className="lab-decision">{decision}</p>
        <dl className="lab-wheels">
          {[["Left wheel", left], ["Right wheel", right]].map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd><span className="meter"><i style={{ transform: `scaleX(${Number(value) / 100})` }} /></span>{value}%</dd>
            </div>
          ))}
        </dl>
      </figcaption>
    </figure>
  );
}
