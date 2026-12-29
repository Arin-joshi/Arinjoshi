export const TAU = Math.PI * 2;
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 to 1 as v goes from a to b, clamped. */
export const span = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
/** Moves v towards goal by at most step. */
export const approach = (v: number, goal: number, step: number) => (v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step));
/** Frame-rate independent share of the distance to cover this frame. */
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** A spring that can overshoot. Splits long frames so it never blows up. */
export function spring(s: { x: number; v: number }, goal: number, stiffness: number, damping: number, dt: number) {
  const steps = Math.max(1, Math.ceil(dt / 0.008));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    s.v += (-(s.x - goal) * stiffness - s.v * damping) * h;
    s.x += s.v * h;
  }
}

const HOLD = 0.14;

/**
 * Career chapter: maps scroll progress to a position along the jobs (0, 1, 2),
 * pausing at each one so it can be read. The 3D camera and the text track both use this.
 */
export function careerTrack(p: number, jobs = 3): number {
  const moves = jobs - 1;
  const move = (1 - HOLD * jobs) / moves;
  let at = 0;
  for (let j = 0; j < moves; j++) {
    const start = HOLD * (j + 1) + move * j;
    at += smooth(span(p, start, start + move));
  }
  return at;
}

/** The stretches of progress where the career chapter pauses, one for each job. */
export function careerStops(jobs = 3): [number, number][] {
  const move = (1 - HOLD * jobs) / (jobs - 1);
  return Array.from({ length: jobs }, (_, j) => [j * (HOLD + move), j * (HOLD + move) + HOLD]);
}
