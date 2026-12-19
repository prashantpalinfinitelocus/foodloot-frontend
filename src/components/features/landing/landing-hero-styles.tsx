import { LANDING_INTRO } from "./landing-stage";

/**
 * Landing hero motion: the white band sweeps in from the left, the bottle rises, already open with its cap off, then
 * (after the logo) the food bubbles drift in and float. The order and timings are `LANDING_INTRO`.
 * Rendered as a hoisted <style> (React 19) because the Turbopack CSS rule in next.config treats every
 * *.css file as global, so CSS Modules are not available.
 */
const LANDING_HERO_CSS = `
.landing-band {
  animation: landing-band-sweep ${LANDING_INTRO.bandMs}ms ease-out both;
}

.landing-rise {
  animation: landing-rise ${LANDING_INTRO.bottleMs}ms cubic-bezier(0.22, 1, 0.36, 1) ${LANDING_INTRO.bottleDelayMs}ms both;
}

.landing-bubble {
  animation:
    landing-bubble-in ${LANDING_INTRO.bubbleMs}ms cubic-bezier(0.22, 1, 0.36, 1) var(--bubble-delay, 0s) both,
    landing-bubble-float 5s ease-in-out calc(var(--bubble-delay, 0s) + ${LANDING_INTRO.bubbleMs}ms) infinite;
}

@keyframes landing-band-sweep {
  from {
    clip-path: inset(0 100% 0 0);
  }
  to {
    clip-path: inset(0 0 0 0);
  }
}

@keyframes landing-rise {
  from {
    opacity: 0;
    transform: translateY(35%);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes landing-bubble-in {
  from {
    opacity: 0;
    transform: translateY(24px) scale(0.4);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes landing-bubble-float {
  0%,
  100% {
    translate: 0 0;
  }
  50% {
    translate: 0 -8px;
  }
}
`;

export const heroClass = {
  band: "landing-band",
  rise: "landing-rise",
  bubble: "landing-bubble",
} as const;

export function LandingHeroStyles() {
  return (
    <style href="landing-hero-motion" precedence="default">
      {LANDING_HERO_CSS}
    </style>
  );
}
