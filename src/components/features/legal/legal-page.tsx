import Link from "next/link";
import type { ReactNode } from "react";

import { LEGAL_ROUTES, PRIVACY_POLICY_URL } from "@/constants/legal/routes";
import { ROUTES } from "@/constants/routes";

export interface LegalBlock {
  /** Plain text or text with inline links. */
  content: ReactNode;
  kind: "heading" | "paragraph" | "bullet";
}

/** A public legal document: title, then headings, paragraphs and bullets in reading order. */
export function LegalPage({ title, blocks }: { title: string; blocks: readonly LegalBlock[] }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 pt-8 pb-16 text-ink md:px-8 md:pt-12">
      <Link href={ROUTES.landing} className="text-sm font-semibold underline underline-offset-2 hover:text-brand">
        ← Back to Food Loot
      </Link>
      <nav aria-label="Legal documents" className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link href={LEGAL_ROUTES.terms} className="underline underline-offset-2 hover:text-brand">
          Terms &amp; Conditions
        </Link>
        <Link href={LEGAL_ROUTES.termsOfUse} className="underline underline-offset-2 hover:text-brand">
          Terms of Use
        </Link>
        <a href={PRIVACY_POLICY_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand">
          Privacy Policy
        </a>
      </nav>
      <h1 className="mt-6 mb-6 font-display text-3xl leading-tight font-bold uppercase md:text-4xl">{title}</h1>
      <div className="flex flex-col gap-4 text-sm leading-[1.6] md:text-base">
        {blocks.map((block, i) =>
          block.kind === "heading" ? (
            <h2 key={i} className="mt-4 text-base font-bold md:text-lg">
              {block.content}
            </h2>
          ) : block.kind === "bullet" ? (
            <p key={i} className="flex gap-2 pl-2">
              <span aria-hidden="true">•</span>
              <span>{block.content}</span>
            </p>
          ) : (
            <p key={i}>{block.content}</p>
          ),
        )}
      </div>
    </main>
  );
}

/** Text that may hold one link to render inside it (the shape the shared legal data files use). */
export function withLink(text: string, link?: { text: string; href: string }): ReactNode {
  const at = link ? text.indexOf(link.text) : -1;
  if (!link || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <a href={link.href} target="_blank" rel="noopener noreferrer" className="underline hover:text-brand">
        {link.text}
      </a>
      {text.slice(at + link.text.length)}
    </>
  );
}
