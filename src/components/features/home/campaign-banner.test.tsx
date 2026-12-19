import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CampaignBanner } from "./campaign-banner";

type Source = { src: string; width: number; height: number } | null;
let home: { heroBanner: Source; heroBannerDesktop: Source };
vi.mock("@/components/common/assets-provider", () => ({ useAssets: () => ({ home }) }));

const phone = { src: "https://cms.test/uploads/hero.jpg", width: 1200, height: 475 };
const desktop = { src: "https://cms.test/uploads/hero_desktop.jpg", width: 2240, height: 520 };

describe("CampaignBanner", () => {
  beforeEach(() => {
    home = { heroBanner: phone, heroBannerDesktop: null };
  });

  it("shows the phone banner everywhere until a desktop banner is uploaded", () => {
    const { container } = render(<CampaignBanner />);

    const image = screen.getByRole("img", { name: /Coke Food Loot/ });
    expect(image.getAttribute("src")).toContain(encodeURIComponent(phone.src));
    expect(container.querySelector("source")).toBeNull();
    expect(screen.getByRole("region", { name: "Coke Food Loot" })).toHaveClass("md:h-[372px]");
  });

  it("serves the wide banner from 768px and the phone banner below, at the desktop file's proportions", () => {
    home = { heroBanner: phone, heroBannerDesktop: desktop };
    const { container } = render(<CampaignBanner />);

    const source = container.querySelector("source");
    expect(source).toHaveAttribute("media", "(min-width: 768px)");
    expect(source?.getAttribute("srcset")).toContain(encodeURIComponent(desktop.src));
    const image = screen.getByRole("img", { name: /Coke Food Loot/ });
    expect(image.getAttribute("srcset")).toContain(encodeURIComponent(phone.src));
    expect(image.getAttribute("srcset")).not.toContain(encodeURIComponent(desktop.src));

    const region = screen.getByRole("region", { name: "Coke Food Loot" });
    expect(region).not.toHaveClass("md:h-[372px]");
    expect(region.style.getPropertyValue("--banner-ratio")).toBe("2240 / 520");
  });
});
