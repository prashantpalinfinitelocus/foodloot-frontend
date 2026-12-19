import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: false } };

/**
 * Any address that isn't a page. It answers 404; a signed-in user sees the not-found screen inside the app (the
 * layout draws it from the address), anyone else the page in `../not-found.tsx`.
 */
export default function MissingPage() {
  notFound();
}
