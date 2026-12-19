// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const get = vi.hoisted(() => vi.fn());
vi.mock("@/lib/admin/api", () => ({ adminApi: { get } }));

import { isApiError } from "@/lib/api/errors";

import { getPartner } from "./partners.service";

const dto = { id: "p1", slug: "dominos", name: "Domino's", logo_url: "https://x/l.png", order_url: "", brand_color: "#006491", show_low_stock: true, active: true };

beforeEach(() => get.mockReset().mockResolvedValue([dto]));

describe("getPartner", () => {
  it("finds the partner in the list, because the backend has no single-partner GET", async () => {
    expect(await getPartner("p1")).toMatchObject({ id: "p1", name: "Domino's", logoUrl: "https://x/l.png" });
    expect(get).toHaveBeenCalledWith("/admin/partners");
  });

  it("answers 404 for an id that is not in the list", async () => {
    const error = await getPartner("nope").catch((e: unknown) => e);
    expect(isApiError(error) && error.isNotFound).toBe(true);
  });
});
