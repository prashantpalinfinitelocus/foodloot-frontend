// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { ADMIN_COOKIE } from "@/constants/admin";

import { GET } from "./route";

describe("GET /admin/session-expired", () => {
  it("clears the rejected admin token and opens the login page, so it can't bounce back to the panel", () => {
    const request = new NextRequest("http://localhost:3000/admin/session-expired", {
      headers: { cookie: `${ADMIN_COOKIE}=expired-token` },
    });

    const response = GET(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/admin/login");
    const cookie = response.cookies.get(ADMIN_COOKIE);
    expect(cookie?.value).toBe("");
    expect(cookie?.maxAge).toBe(0);
    expect(cookie?.path).toBe("/admin");
    expect(cookie?.httpOnly).toBe(true);
  });
});
