"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, type RefObject } from "react";

import { FOOD_ICONS, type FoodIconName } from "@/constants/assets";
import { createBody, settle, step, type World } from "@/lib/utils/food-physics";
import { subscribeTilt } from "@/lib/utils/tilt";

/** Figma "Icon pile (physics)", 07 · Points popped: the 27 icons of the phone pile, in layer order. */
const PILE: readonly FoodIconName[] = [
  "momo", "glass", "cap", "burger", "noodles", "bottle", "pizza", "fries", "drumstick",
  "cone", "donut", "taco", "cap", "glass", "donut", "momo", "pizza", "cone",
  "fries", "bottle", "drumstick", "taco", "burger", "noodles", "taco", "noodles", "cone",
];

/**
 * Phone: 27 icons across 393px at their own size. Desktop (D · 07): the pile three times across 1440px, at 1.5×,
 * overlapping more tightly (smaller bodies) so it stays as low as Figma's (about 170px).
 * A body is a circle a little inside its square icon, so neighbours overlap their empty corners.
 */
function layout(width: number) {
  if (width >= 768) return { scale: 1.5, count: Math.round((81 * width) / 1440), bodyRatio: 0.34 };
  return { scale: 1, count: Math.round((27 * width) / 393), bodyRatio: 0.42 };
}

/** The bodies rest this far into the footer, which hides their bottoms as in Figma. */
const FLOOR_OVERLAP = 12;
/** Spread of the rain: the last icon starts this far above the first, so they land over about a second. */
const RAIN_HEIGHT = 700;
const DEG = Math.PI / 180;

interface Item {
  icon: FoodIconName;
  size: number;
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export interface FoodPileProps {
  /** The footer the pile rests on; its top edge is the floor. */
  floorRef: RefObject<HTMLElement | null>;
}

/**
 * The Points celebration's food: separate icons that rain down from the top and pile up on the footer, then slide,
 * tumble and roll wherever the phone is tilted or turned (gravity follows the tilt sensor). Desktop has no sensor,
 * so its pile just falls. With reduced motion the pile appears already settled and stays still.
 */
export function FoodPile({ floorRef }: FoodPileProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const nodes = useRef<(HTMLDivElement | null)[]>([]);

  const [items, layoutScale, bodyRatio] = useMemo(() => {
    const width = typeof window === "undefined" ? 393 : window.innerWidth;
    const { scale, count, bodyRatio: ratio } = layout(width);
    const list: Item[] = [];
    for (let i = 0; i < count; i++) {
      const icon = PILE[i % PILE.length]!;
      list.push({ icon, size: FOOD_ICONS[icon].width * scale });
    }
    return [list, scale, ratio] as const;
  }, []);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || items.length === 0) return;

    const measure = () => {
      const rect = box.getBoundingClientRect();
      const floor = floorRef.current?.getBoundingClientRect().top;
      return {
        width: rect.width,
        floor: (floor !== undefined && floor > rect.top ? floor - rect.top : rect.height) + FLOOR_OVERLAP,
      };
    };

    const { width, floor } = measure();
    const world: World = {
      width,
      floor,
      gravity: { x: 0, y: 1 },
      bodies: items.map((item, index) => {
        const radius = item.size * bodyRatio;
        const x = radius + Math.random() * Math.max(1, width - 2 * radius);
        const y = -radius - (index / items.length) * RAIN_HEIGHT - Math.random() * 40;
        const body = createBody(x, y, radius, (Math.random() * 50 - 25) * DEG);
        body.spin = (Math.random() - 0.5) * 3;
        return body;
      }),
    };

    const draw = () => {
      world.bodies.forEach((body, index) => {
        const node = nodes.current[index];
        const item = items[index];
        if (!node || !item) return;
        const half = item.size / 2;
        node.style.transform = `translate3d(${body.x - half}px, ${body.y - half}px, 0) rotate(${body.angle}rad)`;
      });
    };

    if (prefersReducedMotion()) {
      settle(world);
      draw();
      return;
    }

    const resize =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            const next = measure();
            world.width = next.width;
            world.floor = next.floor;
          });
    resize?.observe(box);
    const stopTilt = subscribeTilt((gravity) => {
      world.gravity = gravity;
    });

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      step(world, (now - last) / 1000);
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    };
    draw();
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      stopTilt();
    };
  }, [items, bodyRatio, floorRef]);

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      data-testid="food-pile"
      data-scale={layoutScale}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {items.map((item, index) => {
        const icon = FOOD_ICONS[item.icon];
        return (
          <div
            key={index}
            ref={(node) => {
              nodes.current[index] = node;
            }}
            // Parked off-screen until the first frame places it.
            className="absolute top-0 left-0 will-change-transform"
            style={{ width: item.size, height: item.size, transform: "translate3d(-200px, -200px, 0)" }}
          >
            <Image src={icon.src} width={icon.width} height={icon.height} alt="" unoptimized className="size-full" />
          </div>
        );
      })}
    </div>
  );
}
