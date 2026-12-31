import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DirectionalLight, Fog, HemisphereLight, Mesh, NeutralToneMapping,
  PCFShadowMap, PerspectiveCamera, PMREMGenerator, Points, PointsMaterial, Scene, Texture, Vector3, WebGLRenderer, type Material,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { LineFollower } from "@/lib/line-follower.ts";
import { buildCourse } from "./course.ts";
import { buildRobot } from "./robot.ts";
import { buildTrack } from "./track.ts";

export interface SceneController {
  setPlaying(playing: boolean): void;
  nudge(): void;
  dispose(): void;
}

export interface SceneOptions {
  canvas: HTMLCanvasElement;
  playing: boolean;
  onReadings(readings: readonly number[]): void;
  /** The device can't draw the scene well enough. The page goes back to the still picture. */
  onGiveUp(): void;
}

const NAVY = "#050f45";
/** Camera angle beside the robot's nose: 0 is straight in front of it. */
const FACE = 0.62;

export function createScene({ canvas, playing, onReadings, onGiveUp }: SceneOptions): SceneController {
  // Refused on computers that would have to draw 3D without a graphics chip: the still picture is better there.
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const scene = new Scene();
  scene.background = new Color(NAVY);
  scene.fog = new Fog(NAVY, 9, 23);
  const pmrem = new PMREMGenerator(renderer), room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.55;
  room.dispose();
  pmrem.dispose();

  scene.add(new HemisphereLight("#c9d1ff", "#10184f", 0.7));
  const sun = new DirectionalLight("#ffffff", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 1, far: 14 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  const course = buildCourse(), track = buildTrack(course), robot = buildRobot();
  scene.add(track.group, robot.group);
  const start = 470;
  const driver = new LineFollower(course, start);

  // A little dust in the light.
  const dustCount = 110, dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) dustPositions.set([(Math.random() - 0.5) * 24, 0.3 + Math.random() * 5, (Math.random() - 0.5) * 20], i * 3);
  const dust = new Points(
    new BufferGeometry().setAttribute("position", new BufferAttribute(dustPositions, 3)),
    new PointsMaterial({ color: "#9fb2ff", size: 0.045, transparent: true, opacity: 0.55, blending: AdditiveBlending, depthWrite: false }),
  );
  scene.add(dust);

  // Camera: drifts round to keep the robot's face in view. Dragging turns it, and the pointer leans it a little.
  const camera = new PerspectiveCamera(32, 1, 0.1, 60);
  const focus = new Vector3(driver.x, 0.35, driver.z);
  const view = { base: driver.heading + FACE, yaw: 0, pitch: 0, wantYaw: 0, wantPitch: 0, leanX: 0, leanY: 0, drag: null as null | { x: number; y: number; yaw: number; pitch: number } };
  let distance = 7.4;

  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    distance = width / height < 1 ? 8.8 : width < 1200 ? 8.2 : 7.4;
    // On wide screens the words are on the left, so the robot sits right of the middle.
    const beside = matchMedia("(min-width: 64em)").matches;
    if (beside) camera.setViewOffset(width, height, -width * (width < 1200 ? 0.28 : 0.23), -height * 0.05, width, height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }

  function draw(seconds: number, time: number) {
    robot.group.position.set(driver.x, 0, driver.z);
    robot.group.rotation.y = driver.heading;
    robot.update({ readings: driver.readings, speed: isPlaying ? driver.speed : 0, turn: isPlaying ? driver.turn : 0, seconds, time });
    sun.position.set(driver.x + 3, 7, driver.z + 2.4);
    sun.target.position.set(driver.x, 0, driver.z);
    const ease = seconds === 0 ? 1 : 1 - Math.exp(-seconds * 3.2);
    focus.x += (driver.x - focus.x) * ease;
    focus.z += (driver.z - focus.z) * ease;
    view.yaw += (view.wantYaw + view.leanX - view.yaw) * (seconds === 0 ? 1 : 1 - Math.exp(-seconds * 7));
    view.pitch += (view.wantPitch + view.leanY - view.pitch) * (seconds === 0 ? 1 : 1 - Math.exp(-seconds * 7));
    const behind = Math.atan2(Math.sin(driver.heading + FACE - view.base), Math.cos(driver.heading + FACE - view.base));
    view.base += behind * (seconds === 0 ? 1 : 1 - Math.exp(-seconds * 1.1));
    const yaw = view.base + view.yaw, pitch = Math.min(1.25, Math.max(0.2, 0.56 + view.pitch));
    camera.position.set(focus.x + Math.sin(yaw) * Math.cos(pitch) * distance, focus.y + Math.sin(pitch) * distance, focus.z + Math.cos(yaw) * Math.cos(pitch) * distance);
    camera.lookAt(focus);
    onReadings(driver.readings);
    renderer.render(scene, camera);
  }

  // Quality: start sharp, then step down if this device can't keep up.
  const levels = [Math.min(devicePixelRatio, 2), Math.min(devicePixelRatio, 1.25), 0.8];
  let level = 0, slowFor = 0, measured = 0;
  renderer.setPixelRatio(levels[0]!);
  function watchSpeed(milliseconds: number) {
    if (milliseconds > 250) return; // the tab was asleep
    measured += (milliseconds - measured) * 0.05;
    slowFor = measured > 26 ? slowFor + milliseconds : 0;
    if (slowFor < 1500) return;
    slowFor = 0;
    measured = 16;
    if (++level < levels.length) {
      renderer.setPixelRatio(levels[level]!);
      if (level === 2) { sun.castShadow = false; dust.visible = false; }
      resize();
    } else onGiveUp();
  }

  let isPlaying = playing, onScreen = true, frame = 0, last = 0, disposed = false;
  const needsFrames = () => !disposed && onScreen && !document.hidden && (isPlaying || view.drag !== null || settling > 0);
  let settling = 0;
  function tick(now: number) {
    frame = 0;
    const milliseconds = last ? now - last : 16;
    last = now;
    const seconds = Math.min(milliseconds / 1000, 0.05);
    if (isPlaying) {
      driver.advance(seconds);
      track.update(seconds);
      dust.rotation.y += seconds * 0.012;
      watchSpeed(milliseconds);
    } else settling -= seconds;
    if (disposed) return;
    draw(seconds, now / 1000);
    wake();
  }
  function wake() {
    if (needsFrames()) frame ||= requestAnimationFrame(tick);
    else last = 0;
  }

  const listeners = new AbortController(), signal = { signal: listeners.signal };
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    view.drag = { x: e.clientX, y: e.clientY, yaw: view.wantYaw, pitch: view.wantPitch };
    canvas.setPointerCapture(e.pointerId);
    wake();
  }, signal);
  canvas.addEventListener("pointermove", (e) => {
    if (view.drag) {
      view.wantYaw = view.drag.yaw - (e.clientX - view.drag.x) * 0.006;
      if (e.pointerType === "mouse") view.wantPitch = Math.min(0.65, Math.max(-0.32, view.drag.pitch + (e.clientY - view.drag.y) * 0.004));
    } else if (e.pointerType === "mouse" && isPlaying) {
      const box = canvas.getBoundingClientRect();
      view.leanX = -((e.clientX - box.left) / box.width - 0.5) * 0.3;
      view.leanY = ((e.clientY - box.top) / box.height - 0.5) * 0.12;
    }
  }, signal);
  for (const end of ["pointerup", "pointercancel", "lostpointercapture"] as const)
    canvas.addEventListener(end, () => { if (view.drag) { view.drag = null; settling = 0.8; wake(); } }, signal);
  document.addEventListener("visibilitychange", wake, signal);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); onGiveUp(); }, signal);
  const watcher = new IntersectionObserver(([entry]) => { onScreen = entry!.isIntersecting; wake(); });
  watcher.observe(canvas);
  const sizer = new ResizeObserver(() => { resize(); draw(0, 0); });
  sizer.observe(canvas);

  resize();
  // Let the robot settle into its first corner before the first picture.
  for (let i = 0; i < 6; i++) driver.advance(0.1);
  focus.set(driver.x, 0.35, driver.z);
  draw(0, 0);
  wake();

  return {
    setPlaying(next) { isPlaying = next; settling = 0.3; wake(); },
    nudge() { driver.nudge(Math.random() < 0.5 ? 1 : -1); if (!isPlaying) settling = 0.3; wake(); },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      listeners.abort();
      watcher.disconnect();
      sizer.disconnect();
      scene.traverse((part) => {
        if (!(part instanceof Mesh || part instanceof Points)) return;
        part.geometry.dispose();
        for (const material of ([] as Material[]).concat(part.material)) {
          if ("map" in material && material.map instanceof Texture) material.map.dispose();
          material.dispose();
        }
      });
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
