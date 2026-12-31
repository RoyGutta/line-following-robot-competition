import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, type Material,
} from "three";
import type { Course } from "@/lib/line-follower.ts";

export const TRACK_HALF = 0.95;

/** A flat strip that follows the course between two sideways distances, with a colour and opacity on each edge. */
function strip(course: Course, from: number, to: number, y: number, material: Material, edges?: [Color, number, number]): Mesh {
  const n = course.points.length;
  const positions = new Float32Array((n + 1) * 6), normals = new Float32Array((n + 1) * 6), uvs = new Float32Array((n + 1) * 4);
  const colors = edges ? new Float32Array((n + 1) * 8) : null;
  const index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const p = course.at(i), h = course.heading(i), sideX = Math.cos(h), sideZ = -Math.sin(h);
    positions.set([p.x + sideX * from, y, p.z + sideZ * from, p.x + sideX * to, y, p.z + sideZ * to], i * 6);
    normals.set([0, 1, 0, 0, 1, 0], i * 6);
    uvs.set([0, i / n, 1, i / n], i * 4);
    if (colors && edges) {
      const [c, a, b] = edges;
      colors.set([c.r, c.g, c.b, a, c.r, c.g, c.b, b], i * 8);
    }
    if (i < n) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
  if (colors) geometry.setAttribute("color", new BufferAttribute(colors, 4));
  geometry.setIndex(index);
  return new Mesh(geometry, material);
}

function canvasTexture(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The table is a giant prototyping board: rows of soldering pads, like the ones the robots are built on. */
function board(): Mesh {
  const texture = canvasTexture(128, 128, (c) => {
    c.fillStyle = "#07144f";
    c.fillRect(0, 0, 128, 128);
    for (const x of [32, 96]) for (const y of [32, 96]) {
      c.beginPath(); c.arc(x, y, 9, 0, 7); c.fillStyle = "#1f32a0"; c.fill();
      c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fillStyle = "#020728"; c.fill();
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(120, 120);
  texture.anisotropy = 8;
  const mesh = new Mesh(new PlaneGeometry(84, 84), new MeshStandardMaterial({ map: texture, roughness: 0.9, metalness: 0, envMapIntensity: 0.25 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.03;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildTrack(course: Course): { group: Group; update: (seconds: number) => void } {
  const group = new Group();
  group.add(board());

  const surface = strip(course, -TRACK_HALF, TRACK_HALF, 0, new MeshStandardMaterial({ color: "#d5d8e6", roughness: 1, metalness: 0, envMapIntensity: 0.2, side: DoubleSide }));
  surface.receiveShadow = true;
  group.add(surface);
  const line = strip(course, -0.085, 0.085, 0.006, new MeshStandardMaterial({ color: "#04050a", roughness: 0.9, metalness: 0, envMapIntensity: 0.1, side: DoubleSide }));
  line.receiveShadow = true;
  group.add(line);

  const glow = () => new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, fog: true });
  for (const [side, color] of [[1, new Color("#7b4dff")], [-1, new Color("#5cc8d7")]] as const) {
    const edge = side * TRACK_HALF;
    group.add(strip(course, edge - side * 0.045, edge + side * 0.02, 0.008, new MeshBasicMaterial({ color: color.clone().multiplyScalar(1.5), side: DoubleSide })));
    group.add(strip(course, edge, edge + side * 0.85, 0.004, glow(), [color, 0.5, 0]));
    group.add(strip(course, edge, edge - side * 0.5, 0.01, glow(), [color, 0.28, 0]));
  }

  // Short light pulses running along both edges, in the driving direction.
  const pulse = canvasTexture(1, 128, (c) => {
    const g = c.createLinearGradient(0, 128, 0, 0);
    g.addColorStop(0, "#000"); g.addColorStop(0.72, "#000"); g.addColorStop(0.97, "#fff"); g.addColorStop(1, "#000");
    c.fillStyle = g;
    c.fillRect(0, 0, 1, 128);
  });
  pulse.wrapT = RepeatWrapping;
  pulse.repeat.y = 12;
  const pulses = new MeshBasicMaterial({ map: pulse, transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  for (const side of [1, -1]) group.add(strip(course, side * (TRACK_HALF - 0.06), side * (TRACK_HALF + 0.03), 0.012, pulses));

  return { group, update: (seconds) => { pulse.offset.y = (pulse.offset.y - seconds * 0.42) % 1; } };
}
