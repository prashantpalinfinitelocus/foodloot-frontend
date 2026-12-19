"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";

import { getAnswersAction, saveAnswersAction } from "@/actions/answers.actions";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { FOOD_ICONS } from "@/constants/assets";
import { BUY_NOW_BOTTLE } from "@/constants/buy-now";
import {
  isComplete,
  PROFILE_QUESTION_COUNT,
  PROFILE_QUESTIONS,
  type ChoiceQuestion,
  type ProfileAnswers,
  type ProfileQuestion,
  type ScaleQuestion,
} from "@/constants/profile-questions";
import { WINR_ANSWERS, WINR_QUESTIONS } from "@/constants/analytics";
import { useTrackOnce } from "@/hooks/use-track-once";
import { setUserProperties, trackEvent } from "@/lib/analytics/gtag";
import { cn } from "@/lib/utils/cn";
import { haptic } from "@/lib/utils/haptics";

function Chevron({ open }: { open: boolean }) {
  return (
    <span aria-hidden className="relative grid size-8 shrink-0 place-items-center rounded-full bg-white/20 text-white">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={cn("transition-transform", open ? "" : "rotate-180")}>
        <path d="M2 9l5-5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function ChoiceInput({ question, value, onPick }: { question: ChoiceQuestion; value?: string; onPick: (v: string) => void }) {
  return (
    <div role="radiogroup" aria-label={question.text} className="flex flex-col gap-0.5">
      {question.options.map((option) => {
        const checked = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            onClick={() => onPick(option.value)}
            className="flex items-center gap-3 rounded-2xl py-2.5 text-left text-sm font-medium text-ink"
          >
            <span
              aria-hidden
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full border-[1.5px]",
                checked ? "border-brand" : "border-[#bdbdbd]",
              )}
            >
              {checked && <span className="size-2.5 rounded-full bg-brand" />}
            </span>
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** The tilted Coke bottle of Figma's "Bottle knob", the same picture as on Buy now. */
function CokeBottle({ className }: { className?: string }) {
  return (
    <Image
      src={BUY_NOW_BOTTLE.src}
      width={BUY_NOW_BOTTLE.width}
      height={BUY_NOW_BOTTLE.height}
      alt=""
      aria-hidden="true"
      unoptimized
      draggable={false}
      className={cn("max-w-none object-contain", className)}
    />
  );
}

/** Figma "Taste header": three food outlines at 16%, tilted, behind the text. */
const HEADER_ICONS = [
  { icon: FOOD_ICONS.pizza, place: "top-[-4px] right-[46px] size-[52px] rotate-[16deg]" },
  { icon: FOOD_ICONS.momo, place: "top-[29px] right-0 size-10 -rotate-[14deg]" },
  { icon: FOOD_ICONS.fries, place: "top-[39px] right-[97px] size-[34px] -rotate-[20deg]" },
] as const;

function HeaderIcons() {
  return HEADER_ICONS.map(({ icon, place }) => (
    <Image
      key={icon.src}
      src={icon.src}
      width={icon.width}
      height={icon.height}
      alt=""
      aria-hidden="true"
      unoptimized
      // The files are red lines filled white: inverted and screened over the dark header, only light lines show.
      className={cn("pointer-events-none absolute opacity-[0.16] mix-blend-screen [filter:invert(1)_grayscale(1)_brightness(1.4)]", place)}
    />
  ));
}

function ScaleInput({ question, value, onPick }: { question: ScaleQuestion; value?: string; onPick: (v: string) => void }) {
  const steps = Array.from({ length: question.max - question.min + 1 }, (_, i) => question.min + i);
  const picked = value === undefined ? undefined : Number(value);
  const pickedIndex = picked === undefined ? -1 : picked - question.min;
  /** Half a step's width, in %: where the first dot's centre is. */
  const half = 50 / steps.length;
  const name = picked === undefined ? undefined : question.names[picked];
  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className="min-h-7 text-center text-2xl leading-7 font-bold text-brand">
        {name ? `${name}!` : ""}
      </p>
      {/* Figma 17b Q3: 12px dots in a 64px row with their numbers under it; the Coke bottle stands on the chosen one. */}
      <div role="radiogroup" aria-label={question.text} className="relative flex">
        <span
          aria-hidden
          className="absolute top-[30px] h-1 rounded-full bg-[#eee]"
          style={{ left: `${half}%`, right: `${half}%` }}
        />
        {pickedIndex >= 0 && (
          <span
            aria-hidden
            className="absolute top-[30px] h-1 rounded-full bg-brand"
            style={{ left: `${half}%`, width: `${pickedIndex * half * 2}%` }}
          />
        )}
        {steps.map((n, i) => {
          const checked = n === picked;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={String(n)}
              onClick={() => onPick(String(n))}
              className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-xl focus-visible:outline-2 focus-visible:outline-ink"
            >
              <span aria-hidden className="grid h-16 place-items-center">
                {checked ? (
                  <CokeBottle className="h-[67px] w-[35px]" />
                ) : (
                  <span
                    className={cn(
                      "size-3 rounded-full border-2",
                      pickedIndex >= i ? "border-brand bg-brand" : "border-[#bdbdbd] bg-white",
                    )}
                  />
                )}
              </span>
              <span className={cn("text-xs leading-[14px]", checked ? "font-bold text-brand" : "font-medium text-muted")}>{n}</span>
            </button>
          );
        })}
      </div>
      <div className="flex justify-between text-xs text-muted">
        <span>{question.minLabel}</span>
        <span>{question.maxLabel}</span>
      </div>
    </div>
  );
}

function answerLabel(question: ProfileQuestion, value: string): string {
  if (question.kind === "choice") return question.options.find((o) => o.value === value)?.label ?? value;
  const name = question.names[Number(value)];
  return name ? `${value} · ${name}` : value;
}

function trackAnswer(question: ProfileQuestion, value: string | undefined) {
  const tracked = WINR_QUESTIONS[question.key];
  if (!tracked || value === undefined) return;
  const answer = WINR_ANSWERS[value] ?? value;
  setUserProperties({ [tracked.property]: answer });
  trackEvent("winr_question_answered", { question_id: tracked.id, answer_value: answer });
}

interface TasteCardProps {
  open: boolean;
  onToggle: () => void;
}

type Mode = { kind: "ask"; index: number; editing: boolean } | { kind: "done" };

export function TasteCard({ open, onToggle }: TasteCardProps) {
  const headingId = useId();
  const [saved, setSaved] = useState<ProfileAnswers>({});
  const [draft, setDraft] = useState<ProfileAnswers>({});
  const [mode, setMode] = useState<Mode>({ kind: "ask", index: 0, editing: false });
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    getAnswersAction().then((result) => {
      if (!live) return;
      if (result.ok) {
        setSaved(result.data);
        setDraft(result.data);
        if (isComplete(result.data)) setMode({ kind: "done" });
        else setMode({ kind: "ask", index: Math.max(0, PROFILE_QUESTIONS.findIndex((q) => result.data[q.key] === undefined)), editing: false });
      }
      setLoaded(true);
    });
    return () => {
      live = false;
    };
  }, []);

  const complete = isComplete(saved);
  useTrackOnce(open && loaded ? "open" : null, () =>
    trackEvent("winr_section_open", {
      questions_answered_before: PROFILE_QUESTIONS.filter((q) => saved[q.key] !== undefined).length,
    }),
  );
  const title = complete ? "Thanks for sharing!" : "Help us get to know you";
  const subtitle = complete
    ? open
      ? "Rewards that match your taste."
      : `${PROFILE_QUESTION_COUNT} of ${PROFILE_QUESTION_COUNT} answered. Tap to see or edit.`
    : open
      ? "So every reward tastes like you."
      : `${PROFILE_QUESTION_COUNT} quick questions. Better picks for you.`;

  const save = async (answers: ProfileAnswers) => {
    setSaving(true);
    setError(null);
    const result = await saveAnswersAction(answers);
    setSaving(false);
    if (!result.ok) {
      haptic("error");
      setError(result.error.message);
      return;
    }
    haptic("success");
    // Answers edited later are saved again, but the section is completed once.
    if (!complete && isComplete(result.data)) {
      trackEvent("winr_completed", { questions_answered: PROFILE_QUESTION_COUNT });
    }
    setSaved(result.data);
    setDraft(result.data);
    setMode({ kind: "done" });
  };

  const renderAsk = (index: number, editing: boolean) => {
    const question = PROFILE_QUESTIONS[index]!;
    const value = draft[question.key];
    const last = index === PROFILE_QUESTION_COUNT - 1;
    const pick = (v: string) => setDraft((d) => ({ ...d, [question.key]: v }));
    return (
      <>
        <div className="flex flex-col gap-2">
          <p className="text-xs font-bold tracking-[0.06em] text-[#808080] uppercase">
            Question {index + 1} of {PROFILE_QUESTION_COUNT}
          </p>
          <div className="flex gap-1" aria-hidden>
            {PROFILE_QUESTIONS.map((q, i) => (
              <span key={q.key} className={cn("h-1 flex-1 rounded-full", i <= index ? "bg-[#808080]" : "bg-[#eee]")} />
            ))}
          </div>
        </div>
        <p className="text-base leading-[22px] font-semibold text-ink">{question.text}</p>
        {question.kind === "choice" ? (
          <ChoiceInput question={question} value={value} onPick={pick} />
        ) : (
          <ScaleInput question={question} value={value} onPick={pick} />
        )}
        {error && <FieldMessage>{error}</FieldMessage>}
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="secondary"
            aria-label="Back"
            className={cn(
              "size-14 shrink-0 rounded-2xl border-[1.5px] px-0",
              index === 0 && !editing ? "border-[#e6e6e6] text-subtle" : "border-ink",
            )}
            disabled={saving}
            onClick={() => {
              setError(null);
              if (index === 0 || editing) {
                setDraft(saved);
                setMode(complete ? { kind: "done" } : { kind: "ask", index: 0, editing: false });
              } else {
                setMode({ kind: "ask", index: index - 1, editing });
              }
            }}
          >
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" className="size-6">
              <path d="M15 5.5 8.5 12l6.5 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Button>
          {last || editing ? (
            <Button
              type="button"
              size="lg"
              fullWidth
              className="font-display lining-nums"
              loading={saving}
              loadingText="Saving"
              disabled={value === undefined || (!editing && !isComplete({ ...draft }))}
              onClick={() => {
                trackAnswer(question, value);
                void save(draft);
              }}
            >
              Save my answers
            </Button>
          ) : (
            <Button
              type="button"
              size="lg"
              fullWidth
              className="font-display lining-nums"
              disabled={value === undefined}
              onClick={() => {
                trackAnswer(question, value);
                setMode({ kind: "ask", index: index + 1, editing });
              }}
            >
              Next
            </Button>
          )}
        </div>
      </>
    );
  };

  return (
    <section aria-labelledby={headingId} className="overflow-hidden rounded-[20px] border-[1.5px] border-[#e6e6e6] bg-white">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="relative isolate flex w-full items-center gap-3 overflow-hidden bg-ink py-[18px] pr-4 pl-[18px] text-left"
      >
        <HeaderIcons />
        {complete && (
          <span aria-hidden className="relative grid size-6 shrink-0 place-items-center rounded-full bg-white text-brand">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2 6.5l2.5 2.5L10 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
        <span className="relative flex min-w-0 flex-1 flex-col gap-1">
          <span id={headingId} className="text-lg leading-tight font-bold text-white">
            {title}
          </span>
          <span className="text-xs leading-4 font-semibold text-white">{subtitle}</span>
        </span>
        <Chevron open={open} />
      </button>

      {open && loaded && (
        <div className="flex flex-col gap-3.5 p-4">
          {mode.kind === "ask" ? (
            renderAsk(mode.index, mode.editing)
          ) : (
            <ul className="flex flex-col">
              {PROFILE_QUESTIONS.map((q, i) => (
                <li key={q.key} className="flex flex-col gap-2 border-b border-[#e6e6e6] py-3 first:pt-0 last:border-b-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-sm leading-[1.2] font-medium text-muted">{q.text}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setMode({ kind: "ask", index: i, editing: true });
                      }}
                      aria-label={`Edit answer: ${q.text}`}
                      className="shrink-0 text-xs font-bold text-brand underline"
                    >
                      Edit
                    </button>
                  </div>
                  <span className="flex min-h-8 w-fit items-center gap-1.5 rounded-full bg-surface px-3.5 py-2 text-sm leading-4 font-semibold text-ink">
                    {q.kind === "scale" && saved[q.key] !== undefined && <CokeBottle className="h-[21px] w-[11px]" />}
                    {saved[q.key] === undefined ? "" : answerLabel(q, saved[q.key]!)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
