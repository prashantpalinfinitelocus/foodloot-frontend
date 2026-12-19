import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { AppViewProvider, useAppView } from "@/components/common/app-view";
import type { FaqGroup } from "@/types/content";

import { FaqsScreen } from "./faqs-screen";

import { visit } from "../../../../tests/next-router";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

let faqs: FaqGroup[] = [];

vi.mock("@/components/common/app-data", () => ({
  useAppData: () => ({ faqs }),
}));

function CurrentView() {
  return <span data-testid="view">{useAppView().view}</span>;
}

function renderFaqs() {
  visit("/faqs");
  return render(
    <AppViewProvider>
      <FaqsScreen />
      <CurrentView />
    </AppViewProvider>,
  );
}

describe("FaqsScreen", () => {
  it("groups questions by category and reveals an answer on demand", async () => {
    faqs = [
      { category: "codes", title: "Codes", items: [{ question: "Where do I find my code?", answer: "Under the label." }] },
      { category: "points", title: "Points", items: [{ question: "Do Points expire?", answer: "Not before the campaign ends." }] },
    ];
    renderFaqs();

    expect(screen.getByRole("region", { name: "Codes" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Points" })).toBeInTheDocument();
    const question = screen.getByText("Where do I find my code?");
    const details = question.closest("details");
    expect(details).not.toHaveAttribute("open");
    await userEvent.click(question);
    expect(details).toHaveAttribute("open");
  });

  it("explains when no FAQs are available and still offers contact and T&Cs", async () => {
    faqs = [];
    renderFaqs();

    expect(screen.getByText(/FAQs aren.t available right now/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Read the full T&Cs (opens in a new tab)" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Contact us" }));
    expect(screen.getByTestId("view")).toHaveTextContent("help");
    expect(events.all()).toEqual([["support_click", { support_action: "contact_us" }]]);
  });

  it("shows the page title for desktop and ticks when a question opens", async () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    faqs = [{ category: "codes", title: "Codes", items: [{ question: "Where do I find my code?", answer: "Under the label." }] }];
    renderFaqs();

    expect(screen.getByRole("heading", { level: 1, name: "FAQs" })).toBeInTheDocument();
    await userEvent.click(screen.getByText("Where do I find my code?"));
    await waitFor(() => expect(vibrate).toHaveBeenCalledWith(10));
    expect(events.all()).toEqual([["faq_expand", { faq_id: "where_do_i_find_my_code" }]]);
    vibrate.mockClear();
    await userEvent.click(screen.getByText("Where do I find my code?"));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(vibrate).not.toHaveBeenCalled();
    expect(events.all()).toHaveLength(1);
    Reflect.deleteProperty(navigator, "vibrate");
  });
});
