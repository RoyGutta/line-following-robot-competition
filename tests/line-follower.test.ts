import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCourse } from "../components/scene/course.ts";
import { LineFollower, linePosition } from "../lib/line-follower.ts";

/** The real course from the first screen. */
const course = buildCourse();
const PIECES = course.points.length;
const offLine = (robot: LineFollower) => course.nearest(robot.x, robot.z, robot.index).distance;

test("the steering reads left as positive and reports a lost line", () => {
  assert.ok(linePosition([1, 0, 0, 0, 0])! > 0);
  assert.ok(linePosition([0, 0, 0, 0, 1])! < 0);
  assert.equal(linePosition([0, 1, 0, 1, 0]), 0);
  assert.equal(linePosition([0, 0, 0, 0, 0]), null);
});

test("the robot stays on the line and drives all the way round", () => {
  const robot = new LineFollower(course, 0);
  const visited = new Set<number>();
  for (let t = 0; t < 70; t += 1 / 60) {
    robot.advance(1 / 60);
    visited.add(Math.floor(robot.index / (PIECES / 10)));
    if (t > 1) assert.ok(offLine(robot) < 0.35, `off by ${offLine(robot)} after ${t} s`);
  }
  assert.equal(visited.size, 10);
});

test("after a nudge to either side, anywhere on the track, it finds the line again", () => {
  for (const direction of [1, -1] as const)
    for (let start = 0; start < PIECES; start += PIECES / 20) {
      const robot = new LineFollower(course, start);
      robot.advance(0.1);
      robot.nudge(direction); robot.nudge(direction); robot.nudge(direction);
      for (let t = 0; t < 8; t += 1 / 60) robot.advance(1 / 60);
      assert.ok(offLine(robot) < 0.35, `start ${start}, direction ${direction}: off by ${offLine(robot)}`);
    }
});

test("no corner is tighter than the glow beside the track (1.8), so the glow never folds over itself", () => {
  let tightest = Infinity;
  for (let i = 0; i < PIECES; i += 4) {
    const [a, b, c] = [course.at(i - 12), course.at(i), course.at(i + 12)];
    const [ab, bc, ca] = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p!.x - q!.x, p!.z - q!.z)) as [number, number, number];
    const area = Math.abs((b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)) / 2;
    tightest = Math.min(tightest, (ab * bc * ca) / (4 * Math.max(area, 1e-9)));
  }
  assert.ok(tightest > 1.95, `tightest corner: ${tightest.toFixed(2)}`);
});
