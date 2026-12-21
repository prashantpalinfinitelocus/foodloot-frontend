import { useRef } from "react";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useMoreBelow } from "./use-more-below";

let boxHeight = 200;
beforeEach(() => {
  boxHeight = 200;
});

function Box({ content }: { content: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const more = useMoreBelow(ref);
  return (
    <div
      data-testid="box"
      data-more={more}
      ref={(node) => {
        ref.current = node;
        if (!node) return;
        Object.defineProperty(node, "clientHeight", { get: () => boxHeight, configurable: true });
        Object.defineProperty(node, "scrollHeight", { value: content, configurable: true });
      }}
    />
  );
}

describe("useMoreBelow", () => {
  it("is false when everything fits", () => {
    render(<Box content={200} />);
    expect(screen.getByTestId("box")).toHaveAttribute("data-more", "false");
  });

  it("is true while there is more to scroll to, and false at the end", () => {
    render(<Box content={340} />);
    const box = screen.getByTestId("box");
    expect(box).toHaveAttribute("data-more", "true");

    fireEvent.scroll(box, { target: { scrollTop: 140 } });
    expect(box).toHaveAttribute("data-more", "false");

    fireEvent.scroll(box, { target: { scrollTop: 60 } });
    expect(box).toHaveAttribute("data-more", "true");
  });

  it("looks again when the window changes size", () => {
    render(<Box content={340} />);
    const box = screen.getByTestId("box");
    expect(box).toHaveAttribute("data-more", "true");
    boxHeight = 340;
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(box).toHaveAttribute("data-more", "false");
  });
});
