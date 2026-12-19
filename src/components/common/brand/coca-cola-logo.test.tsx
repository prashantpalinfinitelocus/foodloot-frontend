import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { CocaColaLogo } from "./coca-cola-logo";

const UPLOAD = "http://cms.test/uploads/Coca_Cola_Logo_light.png";

vi.mock("@/components/common/assets-provider", () => ({
  useAssets: () => ({ logo: { src: UPLOAD, width: 100, height: 31 } }),
}));

describe("CocaColaLogo", () => {
  it("serves the uploaded file as-is, so a high-resolution upload stays sharp", () => {
    render(<CocaColaLogo />);
    const logo = screen.getByRole("img", { name: "Coca-Cola" });
    expect(logo).toHaveAttribute("src", UPLOAD);
    expect(logo).not.toHaveAttribute("srcset");
  });

  it("draws the red logo as a mask of the same file", () => {
    render(<CocaColaLogo tone="red" />);
    expect(screen.getByRole("img", { name: "Coca-Cola" }).getAttribute("style")).toContain(UPLOAD);
  });
});
