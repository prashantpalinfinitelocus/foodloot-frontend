"use server";

import { PROFILE_QUESTIONS, type ProfileAnswers } from "@/constants/profile-questions";
import { isApiError } from "@/lib/api/server-api";
import { getAnswers, saveAnswers } from "@/services/answers.service";
import type { ActionResult } from "@/types/action";

type AnswersCode = "SESSION_EXPIRED" | "SERVICE_ERROR";
type AnswersResult = ActionResult<ProfileAnswers, AnswersCode>;

const MESSAGES: Record<AnswersCode, string> = {
  SESSION_EXPIRED: "Your session has expired. Please log in again.",
  SERVICE_ERROR: "We couldn't save your answers. Please try again in a moment.",
};

function failure(error: unknown): AnswersResult {
  const code: AnswersCode = isApiError(error) && error.status === 401 ? "SESSION_EXPIRED" : "SERVICE_ERROR";
  return { ok: false, error: { code, message: MESSAGES[code] } };
}

export async function getAnswersAction(): Promise<AnswersResult> {
  try {
    return { ok: true, data: await getAnswers() };
  } catch (error) {
    return failure(error);
  }
}

/** Only the known questions are sent on; anything else the browser adds is dropped. */
export async function saveAnswersAction(answers: ProfileAnswers): Promise<AnswersResult> {
  const clean: ProfileAnswers = {};
  for (const q of PROFILE_QUESTIONS) {
    const value = answers[q.key];
    if (typeof value === "string" && value.length <= 40) clean[q.key] = value;
  }
  if (Object.keys(clean).length === 0) return failure(new Error("no answers"));
  try {
    return { ok: true, data: await saveAnswers(clean) };
  } catch (error) {
    return failure(error);
  }
}
