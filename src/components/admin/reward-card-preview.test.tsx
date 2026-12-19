import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PREVIEW_DATA, PREVIEW_READY } from "@/lib/admin/card-preview";

import { CardPreviewFrame } from "./card-preview-frame";
import { RewardCardPreview } from "./reward-card-preview";

const values = { partnerName: "Domino's", logoUrl: "https://x.com/logo.png", imageUrl: "https://x.com/card.jpg", offer: "Flat ₹50 off", subtitle: "on orders above ₹299", tier: "bite" as const, pointsCost: "600" };

describe("RewardCardPreview (form side)", () => {
  it("sends the current values to the frame when it announces itself, then on every change", () => {
    const { rerender } = render(<RewardCardPreview values={values} />);
    const iframe = screen.getByTitle("Reward card preview (mobile)") as HTMLIFrameElement;
    const post = vi.fn();
    Object.defineProperty(iframe, "contentWindow", { value: { postMessage: post } });
    act(() => {
      window.dispatchEvent(new MessageEvent("message", { data: { type: PREVIEW_READY }, origin: window.location.origin, source: iframe.contentWindow as MessageEventSource }));
    });
    expect(post).toHaveBeenLastCalledWith({ type: PREVIEW_DATA, data: { ...values, mode: "mobile" } }, window.location.origin);
    rerender(<RewardCardPreview values={{ ...values, offer: "Flat ₹75 off" }} />);
    expect(post).toHaveBeenLastCalledWith({ type: PREVIEW_DATA, data: { ...values, offer: "Flat ₹75 off", mode: "mobile" } }, window.location.origin);
  });

  it("toggles to the desktop viewport, which is 768px wide so the site's md layout applies", async () => {
    render(<RewardCardPreview values={values} />);
    expect(screen.getByTitle("Reward card preview (mobile)")).toHaveStyle({ width: "320px" });
    await userEvent.click(screen.getByRole("tab", { name: "Desktop" }));
    expect(screen.getByTitle("Reward card preview (desktop)")).toHaveStyle({ width: "768px" });
  });
});

describe("CardPreviewFrame (iframe side)", () => {
  it("renders the user-site card from posted values and ignores foreign messages", () => {
    const parent = vi.spyOn(window.parent, "postMessage");
    render(<CardPreviewFrame />);
    expect(parent).toHaveBeenCalledWith({ type: PREVIEW_READY }, window.location.origin);
    act(() => {
      window.dispatchEvent(new MessageEvent("message", { data: { type: PREVIEW_DATA, data: { ...values, mode: "desktop" } }, origin: "https://evil.example", source: window.parent }));
    });
    expect(screen.queryByText("Domino's")).not.toBeInTheDocument();
    act(() => {
      window.dispatchEvent(new MessageEvent("message", { data: { type: PREVIEW_DATA, data: { ...values, mode: "desktop" } }, origin: window.location.origin, source: window.parent }));
    });
    expect(screen.getByText("Domino's")).toBeInTheDocument();
    expect(screen.getByText("Flat ₹50 off on orders above ₹299")).toBeInTheDocument();
    expect(screen.getByText("600 Points")).toBeInTheDocument();
    expect(screen.getByText("Bite")).toBeInTheDocument();
    expect(document.querySelector('img[src="https://x.com/card.jpg"]')).not.toBeNull();
  });
});
