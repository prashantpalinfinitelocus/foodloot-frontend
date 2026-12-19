import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/admin/page-header";
import { PartnerForm } from "@/components/admin/partner-form";
import { isApiError } from "@/lib/api/errors";
import { getPartner } from "@/services/admin/partners.service";

export const metadata: Metadata = { title: "Edit partner" };

export default async function EditPartnerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const partner = await getPartner(id).catch((error: unknown) => {
    if (isApiError(error) && (error.isNotFound || error.status === 400)) notFound();
    throw error;
  });
  return (
    <>
      <PageHeader title="Edit partner" subtitle={partner.name} />
      <PartnerForm partner={partner} />
    </>
  );
}
