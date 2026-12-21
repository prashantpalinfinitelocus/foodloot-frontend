import "server-only";

import { ADMIN_API } from "@/constants/admin";
import { adminApi } from "@/lib/admin/api";
import { ApiError } from "@/lib/api/errors";
import type { AdminPartner, PartnerInput } from "@/types/admin";

import { toPartner, type PartnerDto } from "./mappers";

export function toPartnerBody(input: PartnerInput) {
  return {
    slug: input.slug,
    name: input.name,
    logo_url: input.logoUrl,
    order_url: input.orderUrl ?? "",
    brand_color: input.brandColor,
    show_low_stock: input.showLowStock,
    active: input.active,
  };
}

/** The backend has no single-partner GET (only the list), so the partner is picked from the list. */
export async function getPartner(id: string): Promise<AdminPartner> {
  const partners = await adminApi.get<PartnerDto[]>(ADMIN_API.partners);
  const found = partners.find((partner) => partner.id === id);
  if (!found) throw new ApiError("partner not found", 404, ADMIN_API.partner(id), undefined, "HTTP");
  return toPartner(found);
}

export async function createPartner(input: PartnerInput): Promise<AdminPartner> {
  return toPartner(await adminApi.post<PartnerDto>(ADMIN_API.partners, toPartnerBody(input)));
}

export async function updatePartner(id: string, input: PartnerInput): Promise<AdminPartner> {
  return toPartner(await adminApi.put<PartnerDto>(ADMIN_API.partner(id), toPartnerBody(input)));
}

/** DELETE /admin/partners/:id answers 409 with a message while the partner still has rewards. */
export async function deletePartner(id: string): Promise<void> {
  await adminApi.post(ADMIN_API.partnerDelete(id));
}
