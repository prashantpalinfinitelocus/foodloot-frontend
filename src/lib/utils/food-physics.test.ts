import { describe, expect, it } from "vitest";

import { createBody, gravityFromOrientation, settle, step, type World } from "./food-physics";

function world(bodies = [createBody(50, -40, 20)], gravity = { x: 0, y: 1 }): World {
  return { bodies, width: 200, floor: 400, gravity };
}

const close = (value: number, expected: number) => expect(value).toBeCloseTo(expected, 5);

describe("food physics", () => {
  it("drops food in from above the box and rests it on the floor", () => {
    const w = world();
    const body = w.bodies[0]!;
    expect(body.entered).toBe(false);
    settle(w);
    expect(body.entered).toBe(true);
    expect(body.y).toBeCloseTo(400 - 20, 0);
    expect(Math.abs(body.vy)).toBeLessThan(5);
  });

  it("stacks food instead of letting it overlap", () => {
    const w = world([createBody(100, 100, 20), createBody(102, 40, 20), createBody(98, -20, 20)]);
    w.width = 44;
    for (const b of w.bodies) b.x = 22;
    settle(w);
    const ys = w.bodies.map((b) => b.y).sort((a, b) => b - a);
    expect(ys[0]).toBeCloseTo(380, 0);
    expect(ys[0]! - ys[1]!).toBeGreaterThan(36);
    expect(ys[1]! - ys[2]!).toBeGreaterThan(36);
  });

  it("slides the pile to whichever side the phone is turned towards", () => {
    const w = world([createBody(100, 380, 20)]);
    w.gravity = { x: 1, y: 0 };
    settle(w);
    expect(w.bodies[0]!.x).toBeCloseTo(180, 0);
    w.gravity = { x: -1, y: 0 };
    settle(w);
    expect(w.bodies[0]!.x).toBeCloseTo(20, 0);
  });

  it("keeps food inside the box when the phone is upside down", () => {
    const w = world([createBody(100, 300, 20)]);
    settle(w);
    w.gravity = { x: 0, y: -1 };
    settle(w);
    expect(w.bodies[0]!.y).toBeCloseTo(20, 0);
  });

  it("rolls food clockwise as it moves right along the floor", () => {
    const w = world([createBody(40, 380, 20)]);
    w.gravity = { x: 0.6, y: 0.8 };
    for (let i = 0; i < 30; i++) step(w, 1 / 60);
    expect(w.bodies[0]!.vx).toBeGreaterThan(0);
    expect(w.bodies[0]!.spin).toBeGreaterThan(0);
  });

  it("caps a long frame so a backgrounded tab doesn't fling the pile", () => {
    const w = world([createBody(100, 100, 20)]);
    step(w, 5);
    // Five seconds of free fall would leave the box; one capped frame (1/30s) moves it about a pixel.
    expect(w.bodies[0]!.y).toBeLessThan(105);
  });
});

describe("gravityFromOrientation", () => {
  it("points down the screen when the phone is held upright", () => {
    const g = gravityFromOrientation(90, 0);
    close(g.x, 0);
    close(g.y, 1);
  });

  it("points up the screen when the phone is turned upside down", () => {
    const g = gravityFromOrientation(-90, 0);
    close(g.y, -1);
  });

  it("points sideways when the phone is turned on its side", () => {
    close(gravityFromOrientation(0, 90).x, 1);
    close(gravityFromOrientation(0, -90).x, -1);
  });

  it("follows the screen when it rotates to landscape", () => {
    // Phone on its left side with the page turned to landscape: gravity is down the rotated screen again.
    const g = gravityFromOrientation(0, -90, 90);
    close(g.x, 0);
    close(g.y, 1);
  });

  it("barely pulls when the phone lies flat", () => {
    const g = gravityFromOrientation(0, 0);
    expect(Math.hypot(g.x, g.y)).toBeLessThan(0.01);
  });
});
