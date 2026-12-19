import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LandingScreen, LOGIN_AUTO_OPEN_MS } from "./landing-screen";
import { LANDING_INTRO } from "./landing-stage";

vi.mock("next/dynamic", () => ({ default: () => () => null }));

describe("LandingScreen", () => {
  it("brings in the white band, then the bottle, then the logo, then the bubbles, all before the log-in pop-up opens", () => {
    const { container } = render(<LandingScreen />);
    const logo = screen.getByRole("heading", { level: 1 });
    const logoDelay = parseInt(logo.style.animationDelay, 10);
    const bubbleDelays = [...container.querySelectorAll<HTMLElement>(".landing-bubble")].map((bubble) =>
      parseInt(bubble.style.getPropertyValue("--bubble-delay"), 10),
    );
    expect(container.querySelector(".landing-band")).toBeInTheDocument();
    expect(LANDING_INTRO.bottleDelayMs).toBeGreaterThanOrEqual(LANDING_INTRO.bandMs);
    expect(logoDelay).toBeGreaterThanOrEqual(LANDING_INTRO.bottleDelayMs + LANDING_INTRO.bottleMs);
    expect(bubbleDelays).toHaveLength(5);
    expect(Math.min(...bubbleDelays)).toBeGreaterThan(logoDelay);
    expect(Math.max(...bubbleDelays) + LANDING_INTRO.bubbleMs).toBeLessThan(LOGIN_AUTO_OPEN_MS);
  });

  it("shows the Coke Food Loot wordmark as the page heading", () => {
    render(<LandingScreen />);
    expect(screen.getByRole("heading", { level: 1, name: "Coke Food Loot" })).toBeInTheDocument();
  });

  it("keeps a login entry point", () => {
    render(<LandingScreen />);
    expect(screen.getByRole("button", { name: "Login" })).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("renders the five decorative food bubbles from the media library, hidden from assistive tech", () => {
    const bubble = (name: string) => ({ src: `https://cms.example.com/uploads/${name}.svg`, width: 85, height: 85 });
    const { container, rerender } = render(<LandingScreen />);
    const list = () => container.querySelector("ul[aria-hidden='true']");
    expect(list()?.querySelectorAll("li")).toHaveLength(5);
    expect(list()?.querySelectorAll("img")).toHaveLength(0);

    rerender(
      <LandingScreen
        images={{
          bubbleBurger: bubble("bubble_burger"),
          bubbleNoodles: bubble("bubble_noodles"),
          bubbleFries: bubble("bubble_fries"),
          bubbleMomo: bubble("bubble_momo"),
          bubblePizza: bubble("bubble_pizza"),
        }}
      />,
    );
    const images = Array.from(list()?.querySelectorAll("img") ?? []);
    expect(images.map((img) => img.getAttribute("src"))).toEqual([
      "https://cms.example.com/uploads/bubble_burger.svg",
      "https://cms.example.com/uploads/bubble_noodles.svg",
      "https://cms.example.com/uploads/bubble_fries.svg",
      "https://cms.example.com/uploads/bubble_momo.svg",
      "https://cms.example.com/uploads/bubble_pizza.svg",
    ]);
  });

  it("shows the bottle and its cap from the media library, and nothing in their place before upload", () => {
    const { container, rerender } = render(<LandingScreen />);
    expect(container.querySelectorAll("img[src*='bottle']")).toHaveLength(0);

    rerender(
      <LandingScreen
        images={{
          bottle: { src: "/bottle-open.png", width: 520, height: 1355 },
          cap: { src: "/bottle-cap-popped.png", width: 520, height: 1355 },
        }}
      />,
    );
    expect(container.querySelectorAll("img[src*='bottle']")).toHaveLength(2);
  });

  it("draws its background in CSS, with no background image", () => {
    const { container } = render(<LandingScreen />);
    expect(container.querySelector("main")?.style.background).toContain("radial-gradient");
    expect(container.querySelector("img[src*='landing-background']")).toBeNull();
  });

  it("links the legal pages in the footer", () => {
    render(<LandingScreen />);
    expect(screen.getByRole("link", { name: "Privacy Policy (opens in a new tab)" })).toBeInTheDocument();
  });

  it("gives every bubble a spot on the desktop frame as well as the mobile one", () => {
    const { container } = render(<LandingScreen />);
    const burger = container.querySelector<HTMLElement>("ul[aria-hidden='true'] li");
    expect(burger?.style.getPropertyValue("--x")).toBe("21.5");
    expect(burger?.style.getPropertyValue("--dx")).toBe("792");
    expect(burger?.style.getPropertyValue("--dw")).toBe("105");
  });
});
