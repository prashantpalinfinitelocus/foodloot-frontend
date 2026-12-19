import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_ADMIN_OPTIONS } from "@/constants/admin";
import type { AdminBatch, AdminOptions, AdminPartner } from "@/types/admin";

import { CheckBatch } from "./check-batch";
import { AdminOptionsProvider } from "./options-context";
import { AdminToastProvider } from "./toast";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/actions/admin/vouchers.actions", () => ({ batchErrorsCsvAction: vi.fn(), cancelBatchAction: vi.fn(), publishBatchAction: vi.fn() }));

const partner = { id: "p1", name: "McDonald's", brandColor: "#da291c", logoUrl: "" } as unknown as AdminPartner;
const batch: AdminBatch = {
  id: "b1",
  rewardId: "",
  partnerId: "p1",
  source: "file",
  uploadedBy: "",
  rewards: [],
  fileName: "mcd.csv",
  status: "staged",
  totalRows: 3,
  validRows: 0,
  errorRows: 3,
  errors: [
    { row: 2, code: "A", reason: "unknown reward 'Free McFlurry with any meal' for this partner" },
    { row: 3, code: "B", reason: "unknown reward 'Free McFlurry with any meal' for this partner" },
    { row: 4, code: "C", reason: "missing expiry date" },
  ],
  samples: [],
  createdAt: "2026-12-09T00:00:00Z",
};

describe("CheckBatch", () => {
  it("offers Create reward for a reward the file names but the partner lacks, carrying partner, name and batch", () => {
    render(
      <AdminOptionsProvider options={DEFAULT_ADMIN_OPTIONS as unknown as AdminOptions}>
        <AdminToastProvider>
          <CheckBatch batch={batch} rewards={[]} partners={[partner]} now="2026-12-09T00:00:00Z" />
        </AdminToastProvider>
      </AdminOptionsProvider>,
    );
    expect(screen.getByText("Free McFlurry with any meal")).toBeInTheDocument();
    expect(screen.getByText("Needs details")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Create reward" });
    const url = new URL(link.getAttribute("href") ?? "", "http://x");
    expect(url.pathname).toBe("/admin/rewards/new");
    expect(url.searchParams.get("partner")).toBe("p1");
    expect(url.searchParams.get("name")).toBe("Free McFlurry with any meal");
    expect(url.searchParams.get("batch")).toBe("b1");
  });

  it("says one thing when nothing is ready, and numbers ready and rejected sample rows by file row", () => {
    const withSamples: AdminBatch = { ...batch, validRows: 2, errorRows: 1, errors: [{ row: 5, code: "C", reason: "missing expiry date" }], samples: [{ row: 2, code: "AAAAAAAA", rewardId: "r1", expiresAt: "2027-06-01T00:00:00Z" }, { row: 4, code: "BBBBBBBB", rewardId: "r1", expiresAt: "2027-06-01T00:00:00Z" }] };
    const wrap = (b: AdminBatch) => (
      <AdminOptionsProvider options={DEFAULT_ADMIN_OPTIONS as unknown as AdminOptions}>
        <AdminToastProvider>
          <CheckBatch batch={b} rewards={[]} partners={[partner]} now="2026-12-09T00:00:00Z" />
        </AdminToastProvider>
      </AdminOptionsProvider>
    );
    const { unmount } = render(wrap(batch));
    expect(screen.getByText(/Nothing can be added yet\. 3 rows need fixing/)).toBeInTheDocument();
    expect(screen.queryByText(/rows need fixing and will be skipped/)).not.toBeInTheDocument();
    unmount();
    render(wrap(withSamples));
    const rows = screen.getAllByRole("row").slice(1).map((r) => r.textContent ?? "");
    expect(rows.map((r) => r.slice(0, 1))).toEqual(["2", "4", "5"]);
  });
});
