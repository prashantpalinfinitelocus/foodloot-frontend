import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { FileDropZone, formatBytes } from "./file-drop-zone";
import { AdminSwitch, ChipGroup, DateField } from "./form";
import { deriveFaceValue } from "./reward-form";
import { PageHeader } from "./page-header";
import { StatusPill } from "./pill";
import { Stepper } from "./stepper";

describe("admin components", () => {
  it("FileDropZone opens the file picker from anywhere in the box, not just 'browse'", async () => {
    const { container } = render(<FileDropZone file={null} onFile={vi.fn()} />);
    const input = container.querySelector<HTMLInputElement>("input[type=file]");
    const picked = vi.fn();
    input?.addEventListener("click", picked);

    await userEvent.click(screen.getByText(/Drop your file here/));

    expect(picked).toHaveBeenCalledTimes(1);
  });

  it("StatusPill uses the PRD voucher status words", () => {
    render(
      <>
        {(["available", "reserved", "issued", "expired", "removed"] as const).map((s) => (
          <StatusPill key={s} status={s} />
        ))}
      </>,
    );
    for (const label of ["Available", "Reserved", "Issued", "Expired", "Removed"]) expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("AdminSwitch is an accessible switch that reports changes", async () => {
    const onChange = vi.fn();
    render(<AdminSwitch checked={false} onChange={onChange} label="Show only X left" />);
    await userEvent.click(screen.getByRole("switch", { name: "Show only X left" }));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("ChipGroup toggles regions", async () => {
    const onChange = vi.fn();
    render(<ChipGroup ariaLabel="Regions" options={[{ value: "all", label: "All India" }, { value: "south_west", label: "South & West" }]} value={["all"]} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: "South & West" }));
    expect(onChange).toHaveBeenCalledWith(["all", "south_west"]);
    expect(screen.getByRole("button", { name: "All India" })).toHaveAttribute("aria-pressed", "true");
  });

  it("FileDropZone shows the chosen file and lets it be cleared", async () => {
    const onFile = vi.fn();
    const file = new File(["abc"], "codes.csv");
    const { rerender } = render(<FileDropZone file={null} onFile={onFile} />);
    await userEvent.upload(document.querySelector("input[type=file]") as HTMLInputElement, file);
    expect(onFile).toHaveBeenCalledWith(file);
    rerender(<FileDropZone file={file} onFile={onFile} />);
    expect(screen.getByText("codes.csv")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /different file/i }));
    expect(onFile).toHaveBeenLastCalledWith(null);
    expect(formatBytes(2048)).toBe("2.0 KB");
  });

  it("Stepper marks the current step", () => {
    render(<Stepper steps={["Upload file", "Check", "Publish"]} current={1} />);
    expect(screen.getByText("Check").closest("li")).toHaveAttribute("aria-current", "step");
  });

  it("DateField shows the day as 1 Jan 2027 and hands the browser's value back", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<DateField id="starts" value="" onChange={onChange} />);
    expect(screen.getByText("Pick a date")).toBeInTheDocument();
    rerender(<DateField id="starts" value="2027-01-01" onChange={onChange} />);
    expect(screen.getByText("1 Jan 2027")).toBeInTheDocument();
    const input = document.getElementById("starts") as HTMLInputElement;
    expect(input.type).toBe("date");
    expect(input.value).toBe("2027-01-01");
  });

  it("deriveFaceValue reads the first rupee amount of the offer", () => {
    expect(deriveFaceValue("₹100 off on orders above ₹299")).toBe("100");
    expect(deriveFaceValue("Rs 1,500 off on orders above Rs 4999")).toBe("1500");
    expect(deriveFaceValue("Free garlic bread")).toBe("");
  });

  it("PageHeader sets the title at 40px, or 32px for the long-title frames, a little smaller on phones", () => {
    const { rerender } = render(<PageHeader title="Rewards" />);
    expect(screen.getByRole("heading", { name: "Rewards" })).toHaveClass("text-[30px]", "sm:text-[40px]");
    rerender(<PageHeader title="Rewards" size="md" />);
    expect(screen.getByRole("heading", { name: "Rewards" })).toHaveClass("text-[26px]", "sm:text-[32px]");
  });
});
