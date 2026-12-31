"use client";

import { useEffect, useRef, useState } from "react";
import type { SceneController } from "./scene/create-scene.ts";

type Status = "loading" | "ready" | "still";

/** The interactive 3D robot. Until it is ready, or when a device can't draw it, a still picture of it is shown. */
export function TrackScene() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dots = useRef<HTMLDivElement>(null);
  const controller = useRef<SceneController | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    setPlaying(!calm.matches);
    if (saveData) { setStatus("still"); return; }

    const giveUp = () => {
      controller.current?.dispose();
      controller.current = null;
      if (!cancelled) setStatus("still");
    };
    import("./scene/create-scene.ts")
      .then(({ createScene }) => {
        if (cancelled || !canvas.current) return;
        controller.current = createScene({
          canvas: canvas.current,
          playing: !calm.matches,
          onGiveUp: giveUp,
          onReadings: (readings) => {
            const lights = dots.current?.children;
            if (lights) readings.forEach((reading, i) => (lights[i] as HTMLElement | undefined)?.style.setProperty("--level", reading.toFixed(2)));
          },
        });
        setStatus("ready");
      })
      .catch(giveUp);

    const calmChanged = () => { controller.current?.setPlaying(!calm.matches); setPlaying(!calm.matches); };
    calm.addEventListener("change", calmChanged);
    return () => {
      cancelled = true;
      calm.removeEventListener("change", calmChanged);
      controller.current?.dispose();
      controller.current = null;
    };
  }, []);

  const toggle = () => { controller.current?.setPlaying(!playing); setPlaying(!playing); };
  const nudge = () => {
    if (!playing) { controller.current?.setPlaying(true); setPlaying(true); }
    controller.current?.nudge();
  };

  return (
    <div className="scene" data-status={status}>
      <picture>
        <source media="(max-width: 63.99em)" srcSet="/scene-still-small.jpg" width={900} height={1100} />
        <img className="scene-still" src="/scene-still.jpg" alt="" width={1920} height={1100} fetchPriority="high" />
      </picture>
      <canvas ref={canvas} role="img" aria-label="A small 3D robot with five sensors follows a black line around a curving white track." />
      <div className="scene-controls" hidden={status !== "ready"}>
        <div className="sensor-readout">
          <span>What its sensors see</span>
          <div ref={dots} className="sensor-dots" aria-hidden="true"><i /><i /><i /><i /><i /></div>
        </div>
        <button type="button" onClick={nudge}>Nudge it off the line</button>
        <button type="button" onClick={toggle}>{playing ? "Pause" : "Play"}</button>
      </div>
    </div>
  );
}
