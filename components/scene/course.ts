import { CatmullRomCurve3, Vector3 } from "three";
import { Course, type Point } from "../../lib/line-follower.ts";

const CORNERS: [number, number][] = [
  [-10, -1], [-8, -5.6], [-3.4, -6.8], [0.6, -4], [4, -2.6], [7.6, -5.4], [11.6, -3.6], [12, 1.8],
  [8.4, 5], [4, 3.6], [-0.4, 2.4], [-4, 5.4], [-8.6, 4.4],
];

/** The corners are rounded until the tightest one is wide enough for the glow beside the track (see tests). */
export function buildCourse(pieces = 1200): Course {
  const curve = new CatmullRomCurve3(CORNERS.map(([x, z]) => new Vector3(x, 0, z)), true, "centripetal");
  let points: Point[] = curve.getSpacedPoints(pieces).slice(0, pieces).map((p) => ({ x: p.x, z: p.z }));
  const reach = Math.round(pieces / 60);
  for (let pass = 0; pass < 4; pass++) {
    points = points.map((_, i) => {
      let x = 0, z = 0;
      for (let k = -reach; k <= reach; k++) { const p = points[(i + k + pieces) % pieces]!; x += p.x; z += p.z; }
      return { x: x / (2 * reach + 1), z: z / (2 * reach + 1) };
    });
  }
  return new Course(points);
}
