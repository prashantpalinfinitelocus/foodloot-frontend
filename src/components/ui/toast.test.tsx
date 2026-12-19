import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Toast, useToast } from "./toast";

function Harness() {
  const toast = useToast(1000);
  return (
    <>
      <button type="button" onClick={() => toast.show("Number copied")}>
        copy
      </button>
      <Toast message={toast.message} />
    </>
  );
}

afterEach(() => {
  vi.useRealTimers();
});

describe("Toast", () => {
  it("announces a message and hides it after the duration", () => {
    vi.useFakeTimers();
    render(<Harness />);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();

    act(() => screen.getByRole("button").click());
    expect(screen.getByRole("status")).toHaveTextContent("Number copied");

    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
