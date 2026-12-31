"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { RobotMark } from "./RobotMark.tsx";

/**
 * The track from the first screen runs down the whole page beside the content and crosses over between sections.
 * A small robot follows its black line as you scroll and parks on the finish line below. It is decoration: hidden from screen readers, and it stays parked
 * for people who prefer less motion.
 */
export function TapeLine({ children }: { children: ReactNode }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const robot = useRef<HTMLDivElement>(null);
  const [shape, setShape] = useState({ d: "", width: 0, height: 0, finish: 0 });
  /** Pairs of (distance down the page, distance along the tape). */
  const marks = useRef<{ y: number; along: number }[]>([]);
  const zones = useRef<number[]>([]);

  useEffect(() => {
    const root = wrapper.current!;
    const measure = () => {
      const box = root.getBoundingClientRect(), width = root.clientWidth, height = root.clientHeight;
      const crossings = [...root.querySelectorAll<HTMLElement>("[data-cross]")];
      const edge = Math.round((crossings[0]?.offsetLeft ?? 40) / 2); // the middle of the empty margin
      let x = edge, d = `M${x} 0`;
      const ys = [0];
      crossings.forEach((element, i) => {
        const r = element.getBoundingClientRect(), middle = r.top - box.top + r.height / 2;
        const radius = Math.min(r.height / 2 - 8, width / 6);
        const next = i === crossings.length - 1 ? width / 2 : x === edge ? width - edge : edge;
        const way = Math.sign(next - x) || 1;
        d += ` V${middle - radius} Q${x} ${middle} ${x + way * radius} ${middle} H${next - way * radius} Q${next} ${middle} ${next} ${middle + radius}`;
        ys.push(middle - radius, middle + radius);
        x = next;
      });
      d += ` V${height}`;
      ys.push(height);
      zones.current = ys;
      const flag = document.querySelector("[data-finish]")?.getBoundingClientRect();
      /** How far below the end of the tape the middle of the finish line is. */
      const finish = flag ? flag.top + flag.height / 2 - box.bottom : 0;
      setShape({ d, width, height, finish });
    };
    measure();
    const sizer = new ResizeObserver(measure);
    sizer.observe(root);
    return () => sizer.disconnect();
  }, []);

  useEffect(() => {
    const line = path.current, mark = robot.current, root = wrapper.current;
    if (!line || !mark || !root || !shape.d) return;
    // Walk the path once and note how far along it each zone border is.
    const total = line.getTotalLength(), ys = zones.current;
    marks.current = ys.map((y) => {
      let low = 0, high = total;
      for (let i = 0; i < 24; i++) { const half = (low + high) / 2; if (line.getPointAtLength(half).y < y - 0.5) low = half; else high = half; }
      return { y, along: high };
    });
    marks.current[0] = { y: 0, along: 0 };
    marks.current[marks.current.length - 1] = { y: shape.height, along: total };

    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let now = -1, frame = 0;
    const wanted = () => {
      const y = Math.min(shape.height + shape.finish, Math.max(40, innerHeight * 0.52 - root.getBoundingClientRect().top));
      if (y > shape.height) return total + y - shape.height; // on the line, past the end of the tape
      const list = marks.current;
      const i = Math.max(1, list.findIndex((m) => m.y >= y));
      const a = list[i - 1]!, b = list[i]!;
      return a.along + ((y - a.y) / Math.max(1, b.y - a.y)) * (b.along - a.along);
    };
    const place = () => {
      frame = 0;
      const goal = calm.matches ? 40 : wanted();
      const gap = goal - now;
      now = now < 0 || calm.matches || Math.abs(gap) > 3000 ? goal : now + gap * 0.16;
      const on = Math.min(now, total), past = now - on;
      const p = line.getPointAtLength(on), q = line.getPointAtLength(Math.min(total, on + 6)), o = line.getPointAtLength(Math.max(0, on - 6));
      const angle = (Math.atan2(q.y - o.y, q.x - o.x) * 180) / Math.PI - 90;
      mark.style.transform = `translate(${p.x}px, ${p.y + past}px) translate(-50%, -50%) rotate(${angle}deg)`;
      if (!calm.matches && Math.abs(gap) > 0.6) frame = requestAnimationFrame(place);
    };
    const wake = () => { frame ||= requestAnimationFrame(place); };
    place();
    addEventListener("scroll", wake, { passive: true });
    calm.addEventListener("change", wake);
    return () => { cancelAnimationFrame(frame); removeEventListener("scroll", wake); calm.removeEventListener("change", wake); };
  }, [shape]);

  return (
    <div ref={wrapper} className="mat">
      <svg className="tape" width={shape.width} height={shape.height} aria-hidden="true">
        <defs>
          <linearGradient id="tape-edge" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={shape.width} y2="0"><stop stopColor="#7b4dff" /><stop offset="1" stopColor="#4cc9d8" /></linearGradient>
        </defs>
        <path className="tape-edge" d={shape.d} />
        <path className="tape-road" d={shape.d} />
        <path ref={path} className="tape-line" d={shape.d} />
      </svg>
      <div ref={robot} className="tape-robot" aria-hidden="true"><RobotMark /></div>
      {children}
    </div>
  );
}
