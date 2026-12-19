import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, vi } from "vitest";

import { server } from "./tests/msw/server";
import { testRouter, useTestPathname, useTestSearchParams, visit } from "./tests/next-router";

// Components read the route and navigate through `next/navigation`; a test file can still mock it its own way.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  useRouter: () => testRouter,
  usePathname: () => useTestPathname(),
  useSearchParams: () => useTestSearchParams(),
}));

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  server.resetHandlers();
  cleanup();
  for (const method of Object.values(testRouter)) method.mockClear();
  if (typeof window !== "undefined") visit("/");
});
afterAll(() => server.close());
