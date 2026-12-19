import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useWinLookup } from "./use-win-lookup";

let state: Record<string, unknown>;
vi.mock("@/components/common/app-data", () => ({ useAppData: () => state }));

function Probe({ winId }: { winId?: string }) {
  const { win, searching } = useWinLookup(winId);
  return <p data-testid="out">{`${win?.id ?? "none"}|${searching ? "searching" : "done"}`}</p>;
}

const win = (id: string) => ({ id });

beforeEach(() => {
  state = { wins: [win("w1")], winsHasMore: false, winsLoading: false, loadMoreWins: vi.fn(async () => true) };
});

describe("useWinLookup", () => {
  it("finds a win already loaded", () => {
    render(<Probe winId="w1" />);
    expect(screen.getByTestId("out")).toHaveTextContent("w1|done");
  });

  it("reports a win that isn't there once every page is loaded", () => {
    render(<Probe winId="nope" />);
    expect(screen.getByTestId("out")).toHaveTextContent("none|done");
  });

  it("loads the next page of wins while an older one may still be on it", () => {
    state = { ...state, winsHasMore: true };
    render(<Probe winId="w99" />);
    expect(screen.getByTestId("out")).toHaveTextContent("none|searching");
    expect(state.loadMoreWins).toHaveBeenCalledOnce();
  });

  it("stops looking when a page fails to load", async () => {
    state = { ...state, winsHasMore: true, loadMoreWins: vi.fn(async () => false) };
    render(<Probe winId="w99" />);
    await waitFor(() => expect(screen.getByTestId("out")).toHaveTextContent("none|done"));
  });

  it("looks for nothing without an id", () => {
    state = { ...state, winsHasMore: true };
    render(<Probe />);
    expect(screen.getByTestId("out")).toHaveTextContent("none|done");
    expect(state.loadMoreWins).not.toHaveBeenCalled();
  });
});
