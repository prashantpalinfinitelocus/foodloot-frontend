import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PartnerLogoImage } from "./partner-logo-image";

describe("PartnerLogoImage", () => {
  it("zooms a padded SVG logo to fill its circle", () => {
    const { container } = render(<PartnerLogoImage logo={{ src: "http://strapi.test/uploads/Domino_Logo.svg", width: 83, height: 83 }} unoptimized className="size-11 border-4" />);
    const img = screen.getByRole("presentation", { hidden: true });
    expect(img).toHaveAttribute("data-padded", "true");
    expect(img.className).toContain("scale-[1.509]");
    expect(container.firstElementChild?.className).toContain("overflow-hidden");
    expect(container.firstElementChild?.className).toContain("size-11");
  });

  it("draws a PNG logo as it is", () => {
    render(<PartnerLogoImage logo={{ src: "/images/logo.png", width: 52, height: 52 }} />);
    const img = screen.getByRole("presentation", { hidden: true });
    expect(img).not.toHaveAttribute("data-padded");
    expect(img.className).not.toContain("scale-");
  });
});
