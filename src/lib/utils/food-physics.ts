/**
 * A tiny 2D physics world for the Points celebration's food pile (Figma "Icon pile (physics)"): round bodies that
 * fall, stack, roll and slide inside a box under a gravity that follows the phone's tilt. Pure and DOM-free; the
 * caller steps it each animation frame and draws the bodies.
 */

export interface Vector {
  x: number;
  y: number;
}

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Radians. */
  angle: number;
  /** Radians per second. */
  spin: number;
  radius: number;
  /** False until the body has fallen in through the top, so it can start above the box. */
  entered: boolean;
}

export interface World {
  bodies: Body[];
  width: number;
  /** Where the bodies rest when gravity points down (the top of the footer, overlapped a little as in Figma). */
  floor: number;
  /** Unit-ish direction of gravity in screen space (x right, y down); its length scales the pull. */
  gravity: Vector;
}

/** px/s² at full tilt. Brisk, so the food drops like it's thrown in rather than floating. */
export const GRAVITY = 2400;
const SUBSTEPS = 3;
const ITERATIONS = 3;
const RESTITUTION = 0.25;
const FRICTION = 0.35;
const AIR_DRAG = 0.4;
const SPIN_DRAG = 1.6;
const MAX_STEP = 1 / 30;

export function createBody(x: number, y: number, radius: number, angle = 0): Body {
  return { x, y, vx: 0, vy: 0, angle, spin: 0, radius, entered: y - radius >= 0 };
}

/**
 * Gravity in screen space from a `deviceorientation` reading. The device's own gravity direction is
 * (sin γ · cos β, sin β) for x right and y towards the bottom edge; the screen may be rotated by `screenAngle`
 * (screen.orientation.angle) relative to the device, so the vector is turned back by that angle.
 */
export function gravityFromOrientation(beta: number, gamma: number, screenAngle = 0): Vector {
  const b = (beta * Math.PI) / 180;
  const g = (gamma * Math.PI) / 180;
  const x = Math.sin(g) * Math.cos(b);
  const y = Math.sin(b);
  const a = (screenAngle * Math.PI) / 180;
  return { x: x * Math.cos(a) + y * Math.sin(a), y: -x * Math.sin(a) + y * Math.cos(a) };
}

function integrate(world: World, dt: number) {
  const gx = world.gravity.x * GRAVITY;
  const gy = world.gravity.y * GRAVITY;
  const drag = Math.max(0, 1 - AIR_DRAG * dt);
  const spinDrag = Math.max(0, 1 - SPIN_DRAG * dt);
  for (const body of world.bodies) {
    body.vx = (body.vx + gx * dt) * drag;
    body.vy = (body.vy + gy * dt) * drag;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.angle += body.spin * dt;
    body.spin *= spinDrag;
    if (!body.entered && body.y - body.radius >= 0) body.entered = true;
  }
}

/** Bounces a body off a wall with outward normal (nx, ny); sliding along it makes it roll. */
function hitWall(body: Body, nx: number, ny: number, depth: number) {
  body.x += nx * depth;
  body.y += ny * depth;
  const vn = body.vx * nx + body.vy * ny;
  if (vn < 0) {
    body.vx -= (1 + RESTITUTION) * vn * nx;
    body.vy -= (1 + RESTITUTION) * vn * ny;
  }
  // Slip at the contact point (sliding speed minus the surface speed of the spin; clockwise is positive on screen),
  // damped by friction and turned into roll: food sliding right along the floor starts turning clockwise.
  const tx = -ny;
  const ty = nx;
  const slip = body.vx * tx + body.vy * ty - body.spin * body.radius;
  const impulse = slip * FRICTION * 0.5;
  body.vx -= impulse * tx;
  body.vy -= impulse * ty;
  body.spin += impulse / body.radius;
}

function collideWalls(world: World) {
  for (const body of world.bodies) {
    const r = body.radius;
    if (body.x - r < 0) hitWall(body, 1, 0, r - body.x);
    if (body.x + r > world.width) hitWall(body, -1, 0, body.x + r - world.width);
    if (body.y + r > world.floor) hitWall(body, 0, -1, body.y + r - world.floor);
    if (body.entered && body.y - r < 0) hitWall(body, 0, 1, r - body.y);
  }
}

function collidePairs(bodies: Body[]) {
  for (let i = 0; i < bodies.length; i++) {
    const a = bodies[i];
    if (!a) continue;
    for (let j = i + 1; j < bodies.length; j++) {
      const b = bodies[j];
      if (!b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const reach = a.radius + b.radius;
      const distSq = dx * dx + dy * dy;
      if (distSq >= reach * reach) continue;
      const dist = Math.sqrt(distSq) || 0.0001;
      const nx = dx / dist;
      const ny = dy / dist;
      const push = (reach - dist) / 2;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const j1 = (-(1 + RESTITUTION) * vn) / 2;
        a.vx -= j1 * nx;
        a.vy -= j1 * ny;
        b.vx += j1 * nx;
        b.vy += j1 * ny;
      }
      // Rubbing surfaces make both bodies turn, in opposite senses, like gears.
      const tx = -ny;
      const ty = nx;
      const slip = rvx * tx + rvy * ty - (a.spin * a.radius + b.spin * b.radius);
      const jt = slip * FRICTION * 0.25;
      a.vx += jt * tx;
      a.vy += jt * ty;
      b.vx -= jt * tx;
      b.vy -= jt * ty;
      a.spin += jt / a.radius;
      b.spin += jt / b.radius;
    }
  }
}

/** Advances the world by `seconds` (clamped, so a backgrounded tab doesn't explode the pile on return). */
export function step(world: World, seconds: number) {
  const dt = Math.min(Math.max(seconds, 0), MAX_STEP) / SUBSTEPS;
  for (let s = 0; s < SUBSTEPS; s++) {
    integrate(world, dt);
    for (let k = 0; k < ITERATIONS; k++) {
      collidePairs(world.bodies);
      collideWalls(world);
    }
  }
}

/** Runs the world until it comes to rest (or `seconds` pass), for reduced motion: the pile appears settled. */
export function settle(world: World, seconds = 6) {
  const frame = 1 / 60;
  for (let t = 0; t < seconds; t += frame) step(world, frame);
}
