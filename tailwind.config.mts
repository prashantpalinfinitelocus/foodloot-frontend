import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const easeOutExpo = "cubic-bezier(0.22, 1, 0.36, 1)";

const config = {
  theme: {
    extend: {
      colors: {
        background: "#ffffff",
        foreground: "#111111",
        brand: {
          DEFAULT: "#f40009",
          hover: "#dc0008",
          deep: "#9e0006",
        },
        ink: "#111111",
        charcoal: {
          DEFAULT: "#222222",
          soft: "#3a3a3a",
        },
        surface: "#f3f3f3",
        line: "#e2e2e2",
        muted: "#6b6b6b",
        subtle: "#a6a6a6",
        disabled: "#e6e6e6",
      },

      fontFamily: {
        sans: ["TCCC-UnityText", "var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Better With Bold", "var(--font-headline)", "ui-serif", "Georgia", "serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },

      boxShadow: {
        press: "0 5px 0 0 #6e0004",
        "press-dark": "0 4px 0 0 #f40009",
        "press-ink": "0 4px 0 0 #111111",
        "press-ink-lg": "0 6px 0 0 #111111",
        card: "0 12px 32px -12px rgb(0 0 0 / 0.18)",
      },

      animation: {
        float: "float 6s ease-in-out infinite",
        "fade-up": "fade-up 0.35s ease-out both",
        "fade-up-slow": `fade-up-slow 0.7s ${easeOutExpo} both`,
        "label-unfurl": `label-unfurl 0.8s ${easeOutExpo} both`,
        "label-settle": `label-edge 1.4s ${easeOutExpo} both`,
        "pop-bottom": "pop-bottom 0.35s ease-out both",
        "ticket-print": "ticket-print 1.8s cubic-bezier(0.45, 0, 0.25, 1) both",
        "zoom-in": `zoom-in 0.5s ${easeOutExpo} both`,
        "pour-bottle": "pour-bottle 2.8s ease-in-out 0.5s both",
        "pour-stream": "pour-stream 2.8s ease-in-out 0.5s both",
        "pour-fill": "pour-fill 2.8s ease-out 0.5s both",
        // Same timing as pour-fill, so the stream's tip follows the rising surface.
        "pour-stream-length": "pour-stream-length 2.8s ease-out 0.5s both",
        // Pop-up and menu fades, timed from the Figma prototype (CSS's ease-out is Figma's).
        "dissolve-tab": "dissolve 200ms ease-out backwards",
        "dissolve-menu": "dissolve 300ms ease-out backwards",
        "dissolve-dialog": "dissolve 350ms ease-out backwards",
        // Accordions open by growing their rows from 0. Figma: tiers Smart animate 300ms ease-in-out, FAQs 250ms ease-out.
        "accordion-tier": "accordion-open 300ms ease-in-out both",
        "accordion-faq": "accordion-open 250ms ease-out both",
        "loot-card": `loot-card 0.7s ${easeOutExpo} both`,
        // Figma: Dissolve, 250ms ease-out (sub-screens, wallet tabs, pop-up steps).
        dissolve: "dissolve 250ms ease-out both",
        // Figma: Push left, 350ms ease-out (Home's Loot card opening the Loot).
        "screen-push": "screen-push 350ms ease-out backwards",
        // Wallet entrance: long, soft ease-outs so each step glides in rather than snapping.
        "wallet-rise": `wallet-rise 650ms ${easeOutExpo} both`,
        "wallet-drop": `wallet-drop 650ms ${easeOutExpo} both`,
        "bar-grow": `bar-grow 1400ms ${easeOutExpo} both`,
        "cap-jump": "cap-jump 1100ms linear both",
        "pop-in": `pop-in 550ms ${easeOutExpo} both`,
        // Auth pop-up food bubbles: burst out of the bottle's neck (delay set per bubble), then bob gently.
        "bubble-pop": "bubble-pop 650ms ease-out both",
        "bubble-float": "bubble-float 3.6s ease-in-out infinite",
      },

      keyframes: {
        // From the neck (--pop-x/--pop-y away from its spot), small and see-through, overshooting a little.
        "bubble-pop": {
          from: { opacity: "0", transform: "translate(var(--pop-x), var(--pop-y)) scale(0.2)" },
          "35%": { opacity: "1" },
          "70%": { transform: "translate(0, 0) scale(1.08)" },
          to: { opacity: "1", transform: "translate(0, 0) scale(1)" },
        },
        "bubble-float": {
          "0%, 100%": { transform: "translate(0, 0) rotate(0deg)" },
          "50%": { transform: "translate(var(--drift-x), -6px) rotate(var(--sway))" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-up-slow": {
          from: { opacity: "0", transform: "translateY(20px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "ticket-print": {
          from: { transform: "translateY(-101%)" },
          to: { transform: "translateY(0)" },
        },
        "pop-bottom": {
          from: { opacity: "0", transform: "translateY(100%)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "accordion-open": {
          from: { gridTemplateRows: "0fr", opacity: "0" },
          to: { gridTemplateRows: "1fr", opacity: "1" },
        },
        // Pivots on the bottle's mouth and tips in from the upper right on a diagonal, reaching into the
        // banner above. The home screen clips anything past the right edge of the screen.
        "pour-bottle": {
          "0%": { opacity: "0", transform: "rotate(-95deg)" },
          "15%, 72%": { opacity: "1", transform: "rotate(-125deg)" },
          "88%, 100%": { opacity: "0", transform: "rotate(-90deg)" },
        },
        "pour-stream": {
          "0%, 16%": { transform: "scaleY(0)", opacity: "1" },
          "24%, 70%": { transform: "scaleY(1)", opacity: "1" },
          "80%, 100%": { transform: "scaleY(1)", opacity: "0" },
        },
        "pour-fill": {
          "0%, 20%": { height: "0%" },
          "75%, 100%": { height: "100%" },
        },
        "pour-stream-length": {
          "0%, 20%": { height: "var(--stream-from)" },
          "75%, 100%": { height: "var(--stream-to)" },
        },
        "zoom-in": {
          from: { opacity: "0", transform: "scale(0.5)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "loot-card": {
          "0%": {
            opacity: "0",
            transform: "translateX(var(--card-x, 0px)) translateY(12px) rotate(0deg) scale(0.9)",
          },
          "50%": { opacity: "1" },
          "100%": {
            opacity: "1",
            transform:
              "translateX(0) translateY(var(--card-y, 0px)) rotate(var(--card-rotate, 0deg)) scale(var(--card-scale, 1))",
          },
        },
        dissolve: {
          from: { opacity: "0" },
        },
        "screen-push": {
          from: { transform: "translateX(100%)" },
        },
        "wallet-rise": {
          from: { opacity: "0", transform: "translateY(28px)" },
          to: { opacity: "1", transform: "none" },
        },
        "wallet-drop": {
          from: { opacity: "0", transform: "translateY(-28px)" },
          to: { opacity: "1", transform: "none" },
        },
        // Grows from 0 to the width set inline.
        "bar-grow": {
          from: { width: "0%" },
        },
        // Starts at the bottom of the path (--cap-from, measured) and jumps up to its place with a small bounce.
        // Each leg eases like a real hop: slowing to the top, speeding up into the landing.
        "cap-jump": {
          "0%": { transform: "translateY(var(--cap-from, 0px))", animationTimingFunction: "cubic-bezier(0.33, 1, 0.68, 1)" },
          "58%": { transform: "translateY(-16px)", animationTimingFunction: "cubic-bezier(0.32, 0, 0.67, 0)" },
          "76%": { transform: "translateY(0)", animationTimingFunction: "cubic-bezier(0.33, 1, 0.68, 1)" },
          "88%": { transform: "translateY(-5px)", animationTimingFunction: "cubic-bezier(0.32, 0, 0.67, 0)" },
          "100%": { transform: "translateY(0)" },
        },
        "pop-in": {
          from: { opacity: "0", transform: "translateY(10px) scale(0.85)" },
          to: { opacity: "1", transform: "none" },
        },
        "label-edge": {
          "0%": { width: "120%" },
          "100%": { width: "0%" },
        },
        "label-unfurl": {
          "0%": {
            opacity: "0",
            transform: "scaleX(0)",
            transformOrigin: "left center",
          },
          "40%": { opacity: "1" },
          "100%": {
            opacity: "1",
            transform: "scaleX(1)",
            transformOrigin: "left center",
          },
        },
      },
    },
  },
  plugins: [
    plugin(({ addUtilities }) => {
      addUtilities({
        ".no-scrollbar": {
          "scrollbar-width": "none",
          "&::-webkit-scrollbar": { display: "none" },
        },
      });
    }),
  ],
} satisfies Config;

export default config;
