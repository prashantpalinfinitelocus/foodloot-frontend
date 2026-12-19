import type { Metadata } from "next";

import { PageHeader } from "@/components/admin/page-header";
import { PartnerForm } from "@/components/admin/partner-form";

export const metadata: Metadata = { title: "New partner" };

export default function NewPartnerPage() {
  return (
    <>
      <PageHeader title="New partner" subtitle="The brand whose rewards users claim. Its logo shows on every reward card." />
      <PartnerForm />
    </>
  );
}
