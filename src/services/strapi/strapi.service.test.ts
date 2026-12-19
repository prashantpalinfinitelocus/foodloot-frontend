// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server, STRAPI_TEST_URL } from "../../../tests/msw/server";

import { findMany, findOne, findSingle } from "./strapi.service";

const API = `${STRAPI_TEST_URL}/api`;

describe("strapi.service", () => {
  it("findMany reads a collection with query params and the API token", async () => {
    let url = "";
    let auth: string | null = null;
    server.use(
      http.get(`${API}/restaurants`, ({ request }) => {
        url = request.url;
        auth = request.headers.get("authorization");
        return HttpResponse.json({ data: [{ id: 1 }], meta: {} });
      }),
    );

    const result = await findMany<{ id: number }>("restaurants", {
      query: { sort: ["name:asc"] },
    });

    expect(result.data).toEqual([{ id: 1 }]);
    expect(decodeURIComponent(url)).toBe(`${API}/restaurants?sort[0]=name:asc`);
    expect(auth).toBe("Bearer test-token");
  });

  it("findOne URL-encodes the document id", async () => {
    let path = "";
    server.use(
      http.get(`${API}/restaurants/:id`, ({ request }) => {
        path = new URL(request.url).pathname;
        return HttpResponse.json({ data: { id: 1 }, meta: {} });
      }),
    );

    await findOne("restaurants", "a/b c");

    expect(path).toBe("/api/restaurants/a%2Fb%20c");
  });

  it("findSingle reads a single type", async () => {
    server.use(
      http.get(`${API}/homepage`, () => HttpResponse.json({ data: { title: "Home" }, meta: {} })),
    );

    const result = await findSingle<{ title: string }>("homepage");

    expect(result.data.title).toBe("Home");
  });
});
