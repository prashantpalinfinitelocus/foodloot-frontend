import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { LandingHeroStyles, heroClass } from "./landing-hero-styles";

describe("LandingHeroStyles", () => {
  it("defines a keyframe animation for every hero class", () => {
    render(<LandingHeroStyles />);
    const css = document.querySelector("style")?.textContent ?? "";
    for (const name of Object.values(heroClass)) expect(css).toContain(`.${name} {`);
    expect(css).toContain("@keyframes landing-rise");
  });
});
