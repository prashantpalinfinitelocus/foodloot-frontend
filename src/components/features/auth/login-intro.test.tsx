import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AssetsProvider } from "@/components/common/assets-provider";
import { resolveAssets } from "@/lib/media/resolve-assets";

import { LoginIntro } from "./login-intro";

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn().mockReturnValue({ matches: reduce, addEventListener: vi.fn(), removeEventListener: vi.fn() }),
  );
}

describe("LoginIntro", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("can be skipped", () => {
    mockReducedMotion(false);
    const onDone = vi.fn();
    render(<LoginIntro onDone={onDone} />);
    expect(screen.getByRole("dialog", { name: "Welcome to Coke Food Loot" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("takes focus on the overlay, so Skip doesn't open with a focus ring", () => {
    mockReducedMotion(false);
    render(<LoginIntro onDone={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "Welcome to Coke Food Loot" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Skip" })).not.toHaveFocus();
  });

  it("grows the pop-up's own bottle from where it stood onto the one the video opens on", () => {
    mockReducedMotion(false);
    vi.stubGlobal("innerWidth", 393);
    vi.stubGlobal("innerHeight", 852);
    const bottle = { src: "/uploads/straight_bottle.svg", width: 73, height: 192 };
    render(
      <AssetsProvider assets={{ ...resolveAssets([]), bottle }}>
        <LoginIntro onDone={vi.fn()} origin={{ left: 162, top: 180, width: 69, height: 173 }} />
      </AssetsProvider>,
    );
    const image = screen.getByTestId("intro-bottle");
    expect(image.getAttribute("src")).toContain("straight_bottle.svg");
    // It covers the 852px-tall video frame, and starts scaled down to the pop-up's bottle.
    const height = parseFloat(image.style.height);
    expect(height).toBeCloseTo(852 * 1.02, 0);
    const [, x, y, scale] = /translate\((.+)px, (.+)px\) scale\((.+)\)/.exec(image.style.transform) ?? [];
    expect(parseFloat(image.style.left) + Number(x)).toBeCloseTo(162);
    expect(parseFloat(image.style.top) + Number(y)).toBeCloseTo(180);
    expect(height * Number(scale)).toBeCloseTo(173);
  });

  describe("on desktop", () => {
    const origin = { left: 640, top: 40, width: 79, height: 199 };
    const file = (src: string) => ({ src, width: 0, height: 0 });
    const uploaded = { ...resolveAssets([]), bottle: file("/uploads/bottle.svg"), introVideo: file("/uploads/foodLoot.mp4") };

    function renderDesktop(assets: typeof uploaded) {
      vi.stubGlobal("matchMedia", vi.fn((query: string) => ({ matches: query.includes("min-width") })));
      const onDone = vi.fn();
      const { container } = render(
        <AssetsProvider assets={assets}>
          <LoginIntro onDone={onDone} origin={origin} />
        </AssetsProvider>,
      );
      return { onDone, video: container.querySelector("video") };
    }

    it("goes straight on until the desktop video is uploaded, never playing the phone one", () => {
      const { onDone, video } = renderDesktop(uploaded);
      expect(onDone).toHaveBeenCalledTimes(1);
      expect(video).toBeNull();
      expect(screen.queryByTestId("intro-bottle")).not.toBeInTheDocument();
    });

    it("plays the desktop video, filling the screen, once it is uploaded", () => {
      vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
      const { onDone, video } = renderDesktop({ ...uploaded, introVideoDesktop: file("/uploads/foodLoot-desktop.mp4") });
      expect(video).toHaveAttribute("src", "/uploads/foodLoot-desktop.mp4");
      expect(video).toHaveClass("inset-0", "size-full", "object-cover");
      expect(onDone).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "Skip" })).toBeInTheDocument();
    });
  });

  it("shows the campaign name and the legal strip while the animation plays on a phone", () => {
    vi.useFakeTimers();
    try {
      mockReducedMotion(false);
      render(<LoginIntro onDone={vi.fn()} />);
      act(() => vi.advanceTimersByTime(1500));
      expect(screen.getByText("Food Loot")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Privacy Policy/ })).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("finishes straight away for reduced motion", () => {
    mockReducedMotion(true);
    const onDone = vi.fn();
    render(<LoginIntro onDone={onDone} />);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
