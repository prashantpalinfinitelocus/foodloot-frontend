import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CodeLabelSample } from "./code-label-sample";
import { UniqueCodeBanner } from "./unique-code-banner";

let labelBottle: { src: string; width: number; height: number } | null = null;
let labelVideo: { src: string; width: number; height: number } | null = null;
vi.mock("@/components/common/assets-provider", () => ({
  useAssets: () => ({ logo: null, code: { labelBottle, labelVideo, bottleCap: null } }),
}));

describe("UniqueCodeBanner", () => {
  it("shows the default label", () => {
    render(<UniqueCodeBanner />);
    expect(screen.getByText("Your unique code")).toBeInTheDocument();
  });

  it("shows the peeled bottle once its image is in the media library", () => {
    const { container, rerender } = render(<UniqueCodeBanner />);
    expect(container.querySelector("img")).toBeNull();

    labelBottle = { src: "/label-bottle.png", width: 121, height: 320 };
    rerender(<UniqueCodeBanner />);
    expect(container.querySelector("img")).not.toBeNull();
    labelBottle = null;
  });

  it("accepts a custom label", () => {
    render(<UniqueCodeBanner label="Peel here" />);
    expect(screen.getByText("Peel here")).toBeInTheDocument();
  });
});

describe("UniqueCodeBanner with the label animation uploaded", () => {
  beforeEach(() => {
    labelVideo = { src: "/label-animation.mp4", width: 1920, height: 1080 };
  });

  afterEach(() => {
    labelVideo = null;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const video = (container: HTMLElement) => container.querySelector("video");

  it("plays it once, without sound, in place of the drawn label", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const { container } = render(<UniqueCodeBanner />);
    await act(async () => {});

    expect(video(container)).toHaveAttribute("src", "/label-animation.mp4");
    expect(video(container)?.muted).toBe(true);
    expect(video(container)?.loop).toBe(false);
    expect(play).toHaveBeenCalledTimes(1);
    // Still there for a screen reader.
    expect(screen.getByText("Your unique code")).toHaveClass("sr-only");
  });

  it("draws the label when the video can't load", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    const { container } = render(<UniqueCodeBanner />);
    await act(async () => {});
    fireEvent.error(video(container)!);

    expect(video(container)).toBeNull();
    expect(screen.getByText("Your unique code")).not.toHaveClass("sr-only");
  });

  it("draws the label when the browser won't play the video", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(new DOMException("No", "NotAllowedError"));
    const { container } = render(<UniqueCodeBanner />);
    await act(async () => {});

    expect(video(container)).toBeNull();
    expect(screen.getByText("Your unique code")).not.toHaveClass("sr-only");
  });

  it("shows the open label without playing when the user asks for less motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, "duration", "get").mockReturnValue(5.875);
    const { container } = render(<UniqueCodeBanner />);
    fireEvent.loadedMetadata(video(container)!);

    expect(play).not.toHaveBeenCalled();
    expect(video(container)?.currentTime).toBe(5.875);
  });
});

describe("CodeLabelSample", () => {
  it("shows where the code is and a sample", () => {
    render(<CodeLabelSample sampleCode="7KQ2 9XLM A4" />);
    expect(screen.getByRole("figure")).toHaveTextContent("Behind the label7KQ2 9XLM A4");
  });

  it("accepts a custom caption", () => {
    render(<CodeLabelSample sampleCode="AB" caption="Under the cap" />);
    expect(screen.getByText("Under the cap")).toBeInTheDocument();
  });
});
