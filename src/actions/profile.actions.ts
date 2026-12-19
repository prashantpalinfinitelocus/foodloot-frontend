"use server";

import { isApiError } from "@/lib/api/server-api";
import { profileErrors, type ProfileErrors } from "@/lib/utils/validation";
import { updateProfile } from "@/services/profile.service";
import type { ActionResult } from "@/types/action";
import type { ProfileChanges, ProfileInput, UserProfile } from "@/types/auth";

export type ProfileErrorCode = "INVALID_DETAILS" | "SESSION_EXPIRED" | "SERVICE_ERROR";

type ProfileResult = ActionResult<UserProfile | null, ProfileErrorCode> & { fieldErrors?: ProfileErrors };

const MESSAGES: Record<ProfileErrorCode, string> = {
  INVALID_DETAILS: "Please check the highlighted fields.",
  SESSION_EXPIRED: "Your session has expired. Please log in again.",
  SERVICE_ERROR: "Something went wrong. Please try again in a moment.",
};

const SERVER_FIELDS: [RegExp, keyof ProfileErrors, string][] = [
  [/\bname\b/i, "name", "Please enter your name."],
  [/\bemail\b/i, "email", "Enter a valid email address."],
  [/\bpin ?code\b/i, "pinCode", "Enter a 6-digit PIN code."],
];

function serverFieldErrors(message: string | undefined): ProfileErrors {
  const errors: ProfileErrors = {};
  for (const [pattern, field, text] of SERVER_FIELDS) {
    if (message && pattern.test(message)) errors[field] = text;
  }
  return errors;
}

export async function updateProfileAction(input: ProfileInput, changes: ProfileChanges): Promise<ProfileResult> {
  const clean: ProfileInput = {
    name: input.name.trim().slice(0, 60),
    email: input.email?.trim() || undefined,
    address: input.address?.trim().slice(0, 200) || undefined,
    city: input.city?.trim().slice(0, 100) || undefined,
    pinCode: input.pinCode?.trim() || undefined,
    state: input.state?.trim() || undefined,
  };

  const fieldErrors = profileErrors(clean);
  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: { code: "INVALID_DETAILS", message: MESSAGES.INVALID_DETAILS }, fieldErrors };
  }

  try {
    return { ok: true, data: await updateProfile(clean, changes) };
  } catch (error) {
    if (isApiError(error) && error.status === 400) {
      const fromServer = serverFieldErrors(error.serverMessage);
      return {
        ok: false,
        error: {
          code: "INVALID_DETAILS",
          message: Object.keys(fromServer).length > 0 ? MESSAGES.INVALID_DETAILS : "Please check your details and try again.",
        },
        fieldErrors: fromServer,
      };
    }
    const code: ProfileErrorCode = isApiError(error) && error.status === 401 ? "SESSION_EXPIRED" : "SERVICE_ERROR";
    return { ok: false, error: { code, message: MESSAGES[code] } };
  }
}
