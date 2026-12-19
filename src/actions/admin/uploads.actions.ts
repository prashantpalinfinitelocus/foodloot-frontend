"use server";

import { validateImageFile } from "@/lib/admin/image-validation";
import { uploadAdminImage } from "@/services/admin/uploads.service";
import type { UploadedImage } from "@/types/admin";

import { runAdminAction, type AdminActionResult } from "./result";

/** Uploads one picture (form field `file`) for a partner logo or a card image and returns its public URL. */
export async function uploadImageAction(formData: FormData): Promise<AdminActionResult<UploadedImage>> {
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: { code: "INVALID_INPUT", message: "Choose a picture first." } };
  const problem = validateImageFile(file);
  if (problem) return { ok: false, error: { code: "INVALID_FILE", message: problem } };
  return runAdminAction(() => uploadAdminImage(file));
}
