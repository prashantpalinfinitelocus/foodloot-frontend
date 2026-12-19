import type { Metadata } from "next";

import { CardPreviewFrame } from "@/components/admin/card-preview-frame";

export const metadata: Metadata = { title: "Card preview" };

/**
 * The page the admin form embeds in an iframe. A real viewport is the only way to show the user site's
 * mobile and desktop cards faithfully: the card switches layout with media queries, not with its own width.
 */
export default function CardPreviewPage() {
  return <CardPreviewFrame />;
}
