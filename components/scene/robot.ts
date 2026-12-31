import {
  AdditiveBlending, BoxGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, TubeGeometry, Vector3, type Material,
} from "three";
import { SENSOR_OFFSETS, SENSOR_REACH } from "@/lib/line-follower.ts";

/** The robot drives towards +z. Its wheels' axle is at z = 0 and the floor is y = 0. */
export interface Robot {
  group: Group;
  update(state: { readings: readonly number[]; speed: number; turn: number; seconds: number; time: number }): void;
}

const plastic = (color: string, roughness = 0.45) => new MeshStandardMaterial({ color, roughness, metalness: 0.05 });
const metal = (color: string, roughness = 0.28) => new MeshStandardMaterial({ color, roughness, metalness: 0.9 });

function plate(width: number, length: number, radius: number, thickness: number, material: Material): Mesh {
  const s = new Shape(), x = width / 2, y = length / 2;
  s.moveTo(-x + radius, -y);
  s.lineTo(x - radius, -y); s.quadraticCurveTo(x, -y, x, -y + radius);
  s.lineTo(x, y - radius); s.quadraticCurveTo(x, y, x - radius, y);
  s.lineTo(-x + radius, y); s.quadraticCurveTo(-x, y, -x, y - radius);
  s.lineTo(-x, -y + radius); s.quadraticCurveTo(-x, -y, -x + radius, -y);
  const geometry = new ExtrudeGeometry(s, { depth: thickness, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 });
  geometry.rotateX(Math.PI / 2);
  return new Mesh(geometry, material);
}

/** The top of a blue microcontroller board: copper traces, pads and white print. */
function boardTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 384;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#2f43d8"; c.fillRect(0, 0, 512, 384);
  c.strokeStyle = "#5568f5"; c.lineWidth = 5; c.lineJoin = "round";
  for (let i = 0; i < 9; i++) {
    c.beginPath(); c.moveTo(70 + i * 44, 40); c.lineTo(70 + i * 44, 80 + i * 9); c.lineTo(110 + i * 32, 130 + i * 9); c.lineTo(110 + i * 32, 200); c.stroke();
    c.beginPath(); c.moveTo(130 + i * 40, 344); c.lineTo(130 + i * 40, 300 - i * 5); c.lineTo(160 + i * 26, 262 - i * 5); c.stroke();
  }
  c.fillStyle = "#e9ecff";
  for (let i = 0; i < 18; i++) { c.fillRect(66 + i * 24, 46, 9, 4); if (i > 3) c.fillRect(66 + i * 24, 334, 9, 4); }
  c.lineWidth = 3; c.strokeStyle = "#e9ecff"; c.strokeRect(300, 214, 74, 48); c.strokeRect(84, 214, 46, 66);
  for (const [x, y] of [[28, 28], [484, 60], [484, 320], [40, 350]] as const) {
    c.beginPath(); c.arc(x, y, 13, 0, 7); c.fillStyle = "#d8dcf5"; c.fill();
    c.beginPath(); c.arc(x, y, 7, 0, 7); c.fillStyle = "#050a30"; c.fill();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function glowTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d")!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#fff"); g.addColorStop(0.35, "#777"); g.addColorStop(1, "#000");
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

export function buildRobot(): Robot {
  const group = new Group(), body = new Group();
  group.add(body);
  const white = plastic("#f4f4fb", 0.35), purple = plastic("#5b36a8", 0.4), black = plastic("#0c0c12", 0.6), rubber = plastic("#0a0a0d", 0.9), steel = metal("#c9ccd8"), gold = metal("#d9b45a");
  const add = (mesh: Mesh, x: number, y: number, z: number, parent: Group = body) => { mesh.position.set(x, y, z); parent.add(mesh); return mesh; };
  const box = (w: number, h: number, d: number, material: Material, x: number, y: number, z: number) => add(new Mesh(new BoxGeometry(w, h, d), material), x, y, z);
  const rod = (r: number, h: number, material: Material, x: number, y: number, z: number, sides = 20) => add(new Mesh(new CylinderGeometry(r, r, h, sides), material), x, y, z);

  // Two decks held apart by brass spacers.
  add(plate(0.78, 1.46, 0.14, 0.045, white), 0, 0.33, 0.08);
  add(plate(0.74, 1.12, 0.12, 0.04, purple), 0, 0.6, -0.04);
  for (const x of [-0.29, 0.29]) for (const z of [-0.5, 0.4]) { rod(0.03, 0.26, gold, x, 0.45, z, 6); rod(0.04, 0.03, steel, x, 0.625, z, 12); }

  // Motors and wheels.
  const wheels: Group[] = [];
  for (const side of [1, -1]) {
    box(0.17, 0.19, 0.52, plastic("#7b4dff", 0.4), side * 0.27, 0.23, -0.13);
    const wheel = new Group();
    const tyre = new Mesh(new TorusGeometry(0.23, 0.072, 14, 40), rubber);
    tyre.scale.z = 1.25;
    const rim = new Mesh(new CylinderGeometry(0.19, 0.19, 0.1, 32), white);
    rim.rotation.x = Math.PI / 2;
    wheel.add(tyre, rim);
    for (let i = 0; i < 5; i++) {
      const hole = new Mesh(new CylinderGeometry(0.04, 0.04, 0.112, 14), black), a = (i / 5) * Math.PI * 2;
      hole.rotation.x = Math.PI / 2;
      hole.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0);
      wheel.add(hole);
    }
    const hub = new Mesh(new CylinderGeometry(0.035, 0.035, 0.14, 12), steel);
    hub.rotation.x = Math.PI / 2;
    wheel.add(hub);
    const holder = new Group();
    holder.rotation.y = Math.PI / 2;
    holder.position.set(side * 0.49, 0.302, 0);
    holder.add(wheel);
    group.add(holder);
    wheels.push(wheel);
  }
  // Front ball caster.
  rod(0.09, 0.16, black, 0, 0.2, 0.52);
  add(new Mesh(new SphereGeometry(0.085, 20, 14), steel), 0, 0.088, 0.52);

  // Microcontroller board with its sockets, USB port, chip and lights.
  const print = new MeshStandardMaterial({ map: boardTexture(), roughness: 0.45, metalness: 0.1 }), edge = plastic("#2233a8");
  const pcb = box(0.6, 0.03, 0.78, edge, 0, 0.68, -0.02);
  const top = new Mesh(new PlaneGeometry(0.78, 0.6), print);
  top.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  top.position.y = 0.016;
  pcb.add(top);
  box(0.05, 0.085, 0.62, black, 0.265, 0.735, 0.03);
  box(0.05, 0.085, 0.5, black, -0.265, 0.735, 0.08);
  box(0.17, 0.12, 0.2, steel, 0.13, 0.755, -0.36);
  box(0.12, 0.11, 0.18, black, -0.15, 0.75, -0.34);
  box(0.09, 0.04, 0.36, black, -0.09, 0.715, 0.13);
  rod(0.035, 0.07, steel, 0.1, 0.73, -0.12, 16);
  const blink = new MeshBasicMaterial({ color: "#7fe3ee" });
  box(0.03, 0.02, 0.02, blink, 0.13, 0.705, 0.02);
  box(0.03, 0.02, 0.02, new MeshBasicMaterial({ color: "#9dff8f" }), 0.13, 0.705, 0.08);

  // Battery pack between the decks, at the back.
  box(0.36, 0.17, 0.5, plastic("#141432", 0.5), 0, 0.45, -0.3);
  box(0.365, 0.05, 0.505, plastic("#7fe3ee", 0.4), 0, 0.45, -0.3);

  // The distance sensor: the two "eyes" at the front.
  const face = new Group();
  face.position.set(0, 0.74, 0.55);
  body.add(face);
  const faceAdd = (mesh: Mesh, x: number, y: number, z: number) => add(mesh, x, y, z, face);
  faceAdd(new Mesh(new BoxGeometry(0.62, 0.28, 0.035), edge), 0, 0, 0);
  faceAdd(new Mesh(new BoxGeometry(0.1, 0.12, 0.08), black), 0, -0.18, -0.02);
  for (const x of [-0.18, 0.18]) {
    const can = faceAdd(new Mesh(new CylinderGeometry(0.108, 0.108, 0.15, 32), steel), x, 0, 0.08);
    can.rotation.x = Math.PI / 2;
    const mesh = faceAdd(new Mesh(new CircleGeometry(0.086, 28), plastic("#1a1a26", 0.8)), x, 0, 0.157);
    mesh.add(new Mesh(new TorusGeometry(0.05, 0.006, 8, 28), metal("#777b90")));
  }

  // The sensor bar, low over the line, with one light per sensor and the glow it throws on the track.
  box(0.06, 0.02, 0.36, steel, -0.2, 0.3, 0.74);
  box(0.06, 0.02, 0.36, steel, 0.2, 0.3, 0.74);
  for (const x of [-0.2, 0.2]) rod(0.022, 0.18, steel, x, 0.21, SENSOR_REACH, 10);
  box(0.86, 0.035, 0.17, plastic("#1b2ba0", 0.45), 0, 0.125, SENSOR_REACH);
  const glow = glowTexture(), off = new Color("#26306e"), on = new Color("#a6f6ff");
  const lamps = SENSOR_OFFSETS.map((x) => {
    box(0.075, 0.05, 0.075, black, x, 0.092, SENSOR_REACH);
    const lamp = box(0.07, 0.035, 0.07, new MeshBasicMaterial({ color: off }), x, 0.16, SENSOR_REACH);
    const pool = new Mesh(new PlaneGeometry(0.42, 0.42), new MeshBasicMaterial({ map: glow, color: "#5cc8d7", transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.02, SENSOR_REACH);
    group.add(pool);
    return { lamp: lamp.material as MeshBasicMaterial, pool: pool.material as MeshBasicMaterial, level: 0 };
  });

  // Jumper wires, because every real one has them.
  const wire = (color: string, points: [number, number, number][]) =>
    body.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 28, 0.0135, 7), plastic(color, 0.5)));
  wire("#7fe3ee", [[0.265, 0.78, 0.3], [0.36, 0.92, 0.42], [0.3, 0.72, 0.66], [0.16, 0.36, 0.8], [0.12, 0.15, 0.84]]);
  wire("#ffffff", [[0.265, 0.78, 0.24], [0.4, 0.95, 0.36], [0.35, 0.7, 0.66], [0.22, 0.34, 0.8], [0.17, 0.15, 0.84]]);
  wire("#9b7bff", [[-0.265, 0.78, 0.28], [-0.37, 0.9, 0.36], [-0.32, 0.74, 0.46], [-0.12, 0.6, 0.5], [-0.04, 0.6, 0.53]]);
  wire("#7fe3ee", [[-0.265, 0.78, -0.08], [-0.42, 0.88, -0.14], [-0.43, 0.6, -0.2], [-0.33, 0.33, -0.3]]);
  wire("#ffffff", [[-0.265, 0.78, 0], [-0.45, 0.9, -0.04], [-0.46, 0.58, -0.14], [-0.34, 0.3, -0.24]]);

  body.traverse((part) => { part.castShadow = true; });
  wheels.forEach((wheel) => wheel.traverse((part) => { part.castShadow = true; }));

  return {
    group,
    update({ readings, speed, turn, seconds, time }) {
      const left = speed - turn * 0.49, right = speed + turn * 0.49;
      wheels[0]!.rotation.z -= (left * seconds) / 0.3;
      wheels[1]!.rotation.z -= (right * seconds) / 0.3;
      body.rotation.z += (-turn * 0.018 - body.rotation.z) * Math.min(1, seconds * 8);
      face.rotation.y += (turn * 0.12 - face.rotation.y) * Math.min(1, seconds * 6);
      blink.color.set(Math.sin(time * 9) > 0.2 ? "#d8fbff" : "#1c3b66");
      lamps.forEach((lamp, i) => {
        lamp.level += ((readings[i] ?? 0) - lamp.level) * Math.min(1, seconds * 20 + (seconds === 0 ? 1 : 0));
        lamp.lamp.color.lerpColors(off, on, lamp.level);
        lamp.pool.opacity = 0.1 + lamp.level * 0.9;
      });
    },
  };
}
