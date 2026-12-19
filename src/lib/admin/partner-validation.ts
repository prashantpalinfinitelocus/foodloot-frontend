import type { PartnerInput } from "@/types/admin";

import { validateImageLink } from "./image-validation";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const COLOR = /^#[0-9a-f]{6}$/i;

export const slugify = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

export function validatePartner(values: PartnerInput): { input?: PartnerInput; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const name = values.name.trim();
  const slug = (values.slug.trim() || slugify(name)).toLowerCase();
  if (!name) errors.name = "Add the partner's name.";
  if (!slug || !SLUG.test(slug)) errors.slug = "Use lowercase letters, numbers and dashes.";
  if (values.brandColor.trim() && !COLOR.test(values.brandColor.trim())) errors.brandColor = "Use a colour like #e60012.";
  const logoProblem = validateImageLink(values.logoUrl);
  if (logoProblem) errors.logoUrl = logoProblem;
  const orderProblem = validateImageLink(values.orderUrl ?? "");
  if (orderProblem) errors.orderUrl = orderProblem.replace("picture link", "link");
  if (Object.keys(errors).length) return { errors };
  return { errors, input: { ...values, name, slug, brandColor: values.brandColor.trim(), logoUrl: values.logoUrl.trim(), orderUrl: (values.orderUrl ?? "").trim() } };
}
