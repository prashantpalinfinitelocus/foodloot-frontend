import type { Metadata } from "next";

import { LegalPage, type LegalBlock } from "@/components/features/legal/legal-page";
import { TERMS_OF_USE, TERMS_OF_USE_TITLE } from "@/constants/legal/terms-of-use";

export const metadata: Metadata = { title: TERMS_OF_USE_TITLE };

const BLOCKS: LegalBlock[] = TERMS_OF_USE.map((item) => ({
  kind: item.isBold ? "heading" : "paragraph",
  content: item.text,
}));

export default function TermsOfUsePage() {
  return <LegalPage title={TERMS_OF_USE_TITLE} blocks={BLOCKS} />;
}
