import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { WalletChip, WalletChipSkeleton } from "./wallet-chip";

describe("WalletChip", () => {
  it("shows the formatted balance with an accessible label", () => {
    render(<WalletChip balance={54840} />);
    expect(screen.getByText("54,840")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("group", { name: "Wallet balance: 54,840 Points" })).toBeInTheDocument();
  });

  it("renders a decorative skeleton", () => {
    const { container } = render(<WalletChipSkeleton />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });
});
