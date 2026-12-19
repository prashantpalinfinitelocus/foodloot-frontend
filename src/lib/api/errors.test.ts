import { describe, expect, it } from "vitest";

import { ApiError, isApiError } from "./errors";

describe("ApiError", () => {
  it("carries status, URL and details", () => {
    const error = new ApiError("Request failed", 500, "http://x/api/a", { reason: "boom" });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("ApiError");
    expect(error.status).toBe(500);
    expect(error.url).toBe("http://x/api/a");
    expect(error.details).toEqual({ reason: "boom" });
  });

  it("flags 404s through isNotFound", () => {
    expect(new ApiError("x", 404, "u").isNotFound).toBe(true);
    expect(new ApiError("x", 500, "u").isNotFound).toBe(false);
  });

  it("is recognised by isApiError and nothing else is", () => {
    expect(isApiError(new ApiError("x", 0, "u"))).toBe(true);
    expect(isApiError(new Error("x"))).toBe(false);
    expect(isApiError({ status: 404 })).toBe(false);
  });
});
