import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button, buttonVariants } from "./button";

describe("Button", () => {
  it("defaults to type=button so it never submits a form by accident", () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("type", "button");
  });

  it("calls onClick when pressed", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);

    await userEvent.click(screen.getByRole("button", { name: "Go" }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it("does not call onClick when disabled", async () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Go
      </Button>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Go" }));

    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("buttonVariants", () => {
  it("returns different classes per variant and appends custom classes", () => {
    const primary = buttonVariants();
    const secondary = buttonVariants({ variant: "secondary", className: "w-full" });

    expect(primary).not.toBe(secondary);
    expect(secondary).toContain("w-full");
  });
});
