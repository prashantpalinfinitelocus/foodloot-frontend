import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "@/constants/admin";

const EXTENSION_TYPE: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};

const TYPE_LIST = Object.values(IMAGE_TYPES).join(", ");

/** The MIME type to trust for a file: the browser's, or the extension's when the browser leaves it empty. */
export function imageTypeOf(file: { name: string; type: string }): string {
  if (file.type in IMAGE_TYPES) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return file.type === "" ? (EXTENSION_TYPE[ext] ?? "") : "";
}

/** Returns a message for the admin, or undefined when the file can be uploaded. Same rules run again on the server. */
export function validateImageFile(file: { name: string; type: string; size: number }): string | undefined {
  if (!imageTypeOf(file)) return `Use a ${TYPE_LIST} picture.`;
  if (file.size === 0) return "That file is empty.";
  if (file.size > IMAGE_MAX_BYTES) return "That picture is over 5 MB.";
  return undefined;
}

/** A picture link must be https and well formed. An empty value is allowed (the field is then simply unset). */
export function validateImageLink(value: string): string | undefined {
  const text = value.trim();
  if (!text) return undefined;
  if (/\s/.test(text)) return "A link can't contain spaces.";
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return "Enter a full link, starting with https://.";
  }
  if (url.protocol !== "https:") return "Use a link starting with https://.";
  return undefined;
}
