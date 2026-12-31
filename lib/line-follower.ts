/**
 * The robot on the first screen isn't an animation on a path. It is a small simulation of a real line follower:
 * five sensors read the track, and the steering reacts to what they read. That is why it wobbles back after a nudge.
 */
export interface Point { x: number; z: number }

const TAU = Math.PI * 2;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** A closed track, stored as many short pieces. */
export class Course {
  readonly points: Point[];
  constructor(points: Point[]) { this.points = points; }

  at(index: number): Point {
    const n = this.points.length;
    return this.points[((index % n) + n) % n]!;
  }

  heading(index: number): number {
    const a = this.at(index - 1), b = this.at(index + 1);
    return Math.atan2(b.x - a.x, b.z - a.z);
  }

  /** Closest piece of the line. `near` limits the search to the area around the last known piece. */
  nearest(x: number, z: number, near?: number): { index: number; distance: number } {
    const n = this.points.length;
    const reach = near === undefined ? n >> 1 : Math.ceil(n / 14);
    const middle = near ?? 0;
    let index = middle, best = Infinity;
    for (let i = middle - reach; i <= middle + reach; i++) {
      const p = this.at(i);
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < best) { best = d; index = i; }
    }
    return { index: ((index % n) + n) % n, distance: Math.sqrt(best) };
  }
}

/** Sideways position of each sensor, from the robot's left to its right. */
export const SENSOR_OFFSETS = [0.34, 0.17, 0, -0.17, -0.34] as const;
/** How far ahead of the wheels the sensors sit. */
export const SENSOR_REACH = 0.86;
export const LINE_HALF_WIDTH = 0.085;

/** 1 when the sensor is right over the line, 0 when it sees only the track. */
export function sensorReading(distanceToLine: number): number {
  return clamp(1 - (distanceToLine - LINE_HALF_WIDTH * 0.6) / 0.14, 0, 1);
}

/** Where the line is under the sensor bar: positive means to the left. Null when no sensor sees it. */
export function linePosition(readings: readonly number[]): number | null {
  let weighted = 0, total = 0;
  readings.forEach((reading, i) => { weighted += reading * SENSOR_OFFSETS[i]!; total += reading; });
  return total < 0.12 ? null : weighted / total;
}

export class LineFollower {
  x: number; z: number; heading: number;
  speed = 0; turn = 0;
  readings: number[] = [0, 0, 0, 0, 0];
  index: number;
  private lastError = 0;
  private lostFor = 0;

  readonly course: Course;
  constructor(course: Course, startIndex = 0) {
    this.course = course;
    const start = course.at(startIndex);
    this.index = startIndex;
    this.x = start.x;
    this.z = start.z;
    this.heading = course.heading(startIndex);
    this.sense();
  }

  private sense() {
    const sin = Math.sin(this.heading), cos = Math.cos(this.heading);
    this.index = this.course.nearest(this.x, this.z, this.index).index;
    this.readings = SENSOR_OFFSETS.map((side) => {
      const x = this.x + sin * SENSOR_REACH + cos * side;
      const z = this.z + cos * SENSOR_REACH - sin * side;
      return sensorReading(this.course.nearest(x, z, this.index).distance);
    });
  }

  /** Moves the robot forward in time. Always in the same small steps, so slow devices behave the same. */
  advance(seconds: number) {
    for (let left = Math.min(seconds, 0.1); left > 1e-6; left -= 1 / 120) this.step(Math.min(left, 1 / 120));
  }

  private step(dt: number) {
    this.sense();
    const position = linePosition(this.readings);
    let turn: number, target: number;
    if (position !== null) {
      this.lostFor = 0;
      turn = position * 9 + clamp((position - this.lastError) / dt, -3, 3) * 0.32;
      this.lastError = position;
      target = 2.1 * (1 - 0.5 * Math.min(1, Math.abs(position) / 0.34));
    } else {
      // Off the line: turn towards the side that saw it last. After a moment, head back to the track.
      this.lostFor += dt;
      turn = this.lastError >= 0 ? 2 : -2;
      target = 0.9;
      if (this.lostFor > 0.5) {
        const ahead = this.course.at(this.index + Math.round(this.course.points.length / 45));
        let difference = Math.atan2(ahead.x - this.x, ahead.z - this.z) - this.heading;
        difference = ((difference + Math.PI) % TAU + TAU) % TAU - Math.PI;
        turn = clamp(difference * 4, -3, 3);
      }
    }
    this.turn += (clamp(turn, -3.6, 3.6) - this.turn) * Math.min(1, dt * 18);
    this.speed += (target - this.speed) * Math.min(1, dt * 4);
    this.heading += this.turn * dt;
    this.x += Math.sin(this.heading) * this.speed * dt;
    this.z += Math.cos(this.heading) * this.speed * dt;
  }

  /** A push from the side. */
  nudge(direction: 1 | -1) {
    this.x += Math.cos(this.heading) * 0.42 * direction;
    this.z -= Math.sin(this.heading) * 0.42 * direction;
    this.heading += 0.5 * direction;
    this.lastError = -0.3 * direction;
  }
}
