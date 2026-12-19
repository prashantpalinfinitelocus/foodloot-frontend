import type { Metadata } from "next";

import { LegalPage, withLink, type LegalBlock } from "@/components/features/legal/legal-page";
import { TNC_CLAUSES } from "@/constants/legal/tnc-clauses";

export const metadata: Metadata = { title: "Terms & Conditions" };

const BLOCKS: LegalBlock[] = TNC_CLAUSES.flatMap((clause): LegalBlock[] => [
  { kind: "heading", content: `${clause.n}. ${clause.title}` },
  ...clause.blocks.map((b): LegalBlock => {
    if (b.k === "sub") return { kind: "heading", content: b.t };
    if (b.k === "li") return { kind: "bullet", content: withLink(b.t.replace(/^•\s*/, ""), b.link) };
    return { kind: "paragraph", content: withLink(b.t, b.link) };
  }),
]);

export default function TermsAndConditionsPage() {
  return <LegalPage title="Terms & Conditions" blocks={BLOCKS} />;
}
