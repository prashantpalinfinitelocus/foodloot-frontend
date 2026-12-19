import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TasteCard } from "./taste-card";

import { captureEvents } from "../../../../tests/analytics";

const events = captureEvents();

const { getAnswers, saveAnswers } = vi.hoisted(() => ({ getAnswers: vi.fn(), saveAnswers: vi.fn() }));
vi.mock("@/actions/answers.actions", () => ({ getAnswersAction: getAnswers, saveAnswersAction: saveAnswers }));

beforeEach(() => {
  getAnswers.mockReset();
  saveAnswers.mockReset();
});

describe("TasteCard", () => {
  it("is closed with an invitation until opened", async () => {
    getAnswers.mockResolvedValue({ ok: true, data: {} });
    render(<TasteCard open={false} onToggle={() => {}} />);
    expect(screen.getByText("3 quick questions. Better picks for you.")).toBeInTheDocument();
    expect(screen.queryByText(/Question 1 of 3/)).not.toBeInTheDocument();
  });

  it("walks the three questions and saves all the answers", async () => {
    getAnswers.mockResolvedValue({ ok: true, data: {} });
    saveAnswers.mockImplementation(async (a) => ({ ok: true, data: a }));
    render(<TasteCard open onToggle={() => {}} />);

    expect(await screen.findByText("Question 1 of 3")).toBeInTheDocument();
    const next = screen.getByRole("button", { name: "Next" });
    expect(next).toBeDisabled();
    await userEvent.click(screen.getByRole("radio", { name: "It would be my first choice" }));
    await userEvent.click(next);

    expect(screen.getByText("Question 2 of 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "I consume it weekly" }));
    await userEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByText("Question 3 of 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "2" }));
    expect(screen.getByText("Excellent!")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save my answers" }));

    expect(saveAnswers).toHaveBeenCalledWith({ consider_next_drink: "first_choice", consumption_frequency: "weekly", feeling: "2" });
    expect(await screen.findByText("2 · Excellent")).toBeInTheDocument();
    expect(events.all()).toEqual([
      ["winr_section_open", { questions_answered_before: 0 }],
      ["winr_question_answered", { question_id: "q1_consideration", answer_value: "first_choice" }],
      ["winr_question_answered", { question_id: "q2_frequency", answer_value: "weekly" }],
      ["winr_question_answered", { question_id: "q3_sentiment", answer_value: "2" }],
      ["winr_completed", { questions_answered: 3 }],
    ]);
    expect(screen.getByText("Thanks for sharing!")).toBeInTheDocument();
  });

  it("shows saved answers and lets one be edited", async () => {
    getAnswers.mockResolvedValue({ ok: true, data: { consider_next_drink: "first_choice", consumption_frequency: "weekly", feeling: "2" } });
    saveAnswers.mockImplementation(async (a) => ({ ok: true, data: { consider_next_drink: "first_choice", consumption_frequency: "monthly", feeling: "2", ...a } }));
    render(<TasteCard open onToggle={() => {}} />);

    expect(await screen.findByText("I consume it weekly")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Edit answer: How often/ }));
    await userEvent.click(screen.getByRole("radio", { name: "I consume it at least once a month" }));
    await userEvent.click(screen.getByRole("button", { name: "Save my answers" }));

    expect(await screen.findByText("I consume it at least once a month")).toBeInTheDocument();
    // The section was completed before: an edited answer is reported, completing it isn't again.
    expect(events.all()).toEqual([
      ["winr_section_open", { questions_answered_before: 3 }],
      ["winr_question_answered", { question_id: "q2_frequency", answer_value: "monthly" }],
    ]);
  });

  it("shows the error and keeps the answers when saving fails", async () => {
    getAnswers.mockResolvedValue({ ok: true, data: { consider_next_drink: "first_choice", consumption_frequency: "weekly" } });
    saveAnswers.mockResolvedValue({ ok: false, error: { code: "SERVICE_ERROR", message: "We couldn't save your answers." } });
    render(<TasteCard open onToggle={() => {}} />);

    expect(await screen.findByText("Question 3 of 3")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("radio", { name: "0" }));
    await userEvent.click(screen.getByRole("button", { name: "Save my answers" }));
    expect(await screen.findByText("We couldn't save your answers.")).toBeInTheDocument();
    expect(events.named("winr_completed")).toEqual([]);
  });
});
