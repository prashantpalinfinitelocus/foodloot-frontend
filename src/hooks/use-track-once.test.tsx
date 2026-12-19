import { render } from "@testing-library/react";
import { StrictMode } from "react";
import { expect, it, vi } from "vitest";

import { useTrackOnce } from "./use-track-once";

function Probe({ on, track }: { on: string | null; track: () => void }) {
  useTrackOnce(on, track);
  return null;
}

it("runs once per key, through StrictMode, re-renders and new callbacks", () => {
  const track = vi.fn();
  const show = (on: string | null) => (
    <StrictMode>
      <Probe on={on} track={() => track(on)} />
    </StrictMode>
  );
  const { rerender } = render(show(null));
  expect(track).not.toHaveBeenCalled();
  rerender(show("a"));
  rerender(show("a"));
  expect(track.mock.calls).toEqual([["a"]]);
  rerender(show("b"));
  expect(track.mock.calls).toEqual([["a"], ["b"]]);
  // Closed and opened again counts again.
  rerender(show(null));
  rerender(show("b"));
  expect(track).toHaveBeenCalledTimes(3);
});
