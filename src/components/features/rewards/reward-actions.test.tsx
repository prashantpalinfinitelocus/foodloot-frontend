import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { Win } from "@/types/rewards";

import { CopyCodeButton, RedeemLink } from "./reward-actions";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

let redeemUrl = "https://order.example.com/pizza";
vi.mock("@/components/common/app-data", () => ({ useAppData: () => ({ balance: 7620, partnerById: () => ({ id: "p", name: "E2E Pizza Co", redeemUrl }) }) }));

const win = { id: "w1", rewardId: "r1", partnerId: "p", tier: "bite", code: "SECRET-1" } as Win;

describe("CopyCodeButton", () => {
  it("reports the copy without the voucher code", async () => {
    render(<CopyCodeButton win={win} source="claim_success" />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Copy code" }));
    expect(events.all()).toEqual([["copy_code_click", { reward_id: "r1", partner_name: "E2E Pizza Co", source_screen: "claim_success" }]]);
  });
});

describe("RedeemLink", () => {
  it("reports the tap that opens the partner", async () => {
    redeemUrl = "https://order.example.com/pizza";
    render(<RedeemLink partnerId="p" win={win} source="reward_detail" />);
    const link = screen.getByRole("link");
    link.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(link);
    expect(events.all()).toEqual([
      ["redeem_now_click", { reward_id: "r1", partner_name: "E2E Pizza Co", tier: "bite", points_balance: 7620, source_screen: "reward_detail" }],
    ]);
  });

  it("opens the partner order link in a new tab with noopener", () => {
    redeemUrl = "https://order.example.com/pizza";
    render(<RedeemLink partnerId="p" win={win} source="claim_success" />);
    const link = screen.getByRole("link", { name: /Order on E2E Pizza Co/ });
    expect(link).toHaveAttribute("href", "https://order.example.com/pizza");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  });

  it("draws the button afresh when a touch user returns from the partner's page", () => {
    redeemUrl = "https://order.example.com/pizza";
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    try {
      render(<RedeemLink partnerId="p" win={win} source="claim_success" />);
      const pressed = screen.getByRole("link");
      fireEvent(window, new Event("pageshow"));
      expect(screen.getByRole("link")).toBe(pressed);

      pressed.addEventListener("click", (event) => event.preventDefault());
      fireEvent.click(pressed);
      fireEvent(window, new Event("pageshow"));
      expect(screen.getByRole("link")).not.toBe(pressed);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("can leave the button out when the caller prefers", () => {
    redeemUrl = "";
    const { container } = render(<RedeemLink partnerId="p" win={win} source="claim_success" missing="hide" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("keeps the button in place but disabled, never an empty href, when the partner has no order link", () => {
    redeemUrl = "";
    render(<RedeemLink partnerId="p" win={win} source="claim_success" label="Redeem now" />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.getByRole("button", { name: "Redeem now" })).toBeDisabled();
  });
});
