// @vitest-environment node
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { BACKEND_TEST_URL, server } from "../../tests/msw/server";

import { getFaqs } from "./content.service";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "access-1" }) }),
}));

describe("getFaqs", () => {
  it("groups the FAQs from GET /content/faqs by category, in the order they arrive", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/content/faqs`, () =>
        HttpResponse.json({
          success: true,
          data: [
            { question: " Where do I find my code? ", answer: " Behind the label. ", category: "Codes" },
            { question: "What is the Feast?", answer: "The step after Bite.", category: "rewards" },
            { question: "How many codes a day?", answer: "Up to 2.", category: "codes" },
            { question: "Do I need an app?", answer: "No.", category: "my_account" },
            { question: "No category?", answer: "Goes under Other." },
          ],
        }),
      ),
    );

    expect(await getFaqs()).toEqual([
      {
        category: "codes",
        title: "Codes",
        items: [
          { question: "Where do I find my code?", answer: "Behind the label." },
          { question: "How many codes a day?", answer: "Up to 2." },
        ],
      },
      { category: "rewards", title: "Rewards", items: [{ question: "What is the Feast?", answer: "The step after Bite." }] },
      { category: "my_account", title: "My account", items: [{ question: "Do I need an app?", answer: "No." }] },
      { category: "other", title: "Other", items: [{ question: "No category?", answer: "Goes under Other." }] },
    ]);
  });

  it("orders FAQs by sortOrder, as the backend sends them, with unordered ones last", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/content/faqs`, () =>
        HttpResponse.json({
          success: true,
          data: [
            { question: "What is the Loot?", answer: "Three coupons.", category: "loot", sortOrder: 4 },
            { question: "No order?", answer: "Last.", category: "codes" },
            { question: "How do I earn points?", answer: "Enter a code.", category: "codes", sortOrder: 1 },
            { question: "Where do I use my reward?", answer: "Partner app.", category: "rewards", sortOrder: 3 },
            { question: "How many codes a day?", answer: "Two.", category: "codes", sortOrder: 2 },
          ],
        }),
      ),
    );

    expect(await getFaqs()).toEqual([
      {
        category: "codes",
        title: "Codes",
        items: [
          { question: "How do I earn points?", answer: "Enter a code." },
          { question: "How many codes a day?", answer: "Two." },
          { question: "No order?", answer: "Last." },
        ],
      },
      { category: "rewards", title: "Rewards", items: [{ question: "Where do I use my reward?", answer: "Partner app." }] },
      { category: "loot", title: "Loot", items: [{ question: "What is the Loot?", answer: "Three coupons." }] },
    ]);
  });

  it("skips FAQs without a question or an answer, and copes with a list that isn't one", async () => {
    server.use(
      http.get(`${BACKEND_TEST_URL}/content/faqs`, () =>
        HttpResponse.json({ success: true, data: [{ question: "Q", answer: " " }, { question: "", answer: "A" }] }),
      ),
    );
    expect(await getFaqs()).toEqual([]);

    server.use(http.get(`${BACKEND_TEST_URL}/content/faqs`, () => HttpResponse.json({ success: true, data: null })));
    expect(await getFaqs()).toEqual([]);
  });
});
