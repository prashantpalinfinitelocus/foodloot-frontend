"use client";

import { useEffect, useState } from "react";

import { OfferCardFace } from "@/components/features/rewards/offer-card-face";
import { isPreviewData, offerLine, pointsLabel, PREVIEW_DATA, PREVIEW_FRAME, PREVIEW_READY, toCardPartner, type CardPreviewData } from "@/lib/admin/card-preview";

/** Inside the iframe: renders the user site's card from the values the admin form posts. */
export function CardPreviewFrame() {
  const [data, setData] = useState<CardPreviewData>();

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const message = event.data as { type?: string; data?: unknown } | null;
      if (message?.type === PREVIEW_DATA && isPreviewData(message.data)) setData(message.data);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: PREVIEW_READY }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <div className="flex min-h-screen items-start justify-center bg-white px-4 pt-8" data-testid="card-preview-frame">
      {data ? (
        <div style={{ width: PREVIEW_FRAME[data.mode].card }} data-mode={data.mode}>
          <OfferCardFace
            partner={toCardPartner(data)}
            tier={data.tier}
            offer={offerLine(data.offer, data.subtitle)}
            stub={pointsLabel(data.pointsCost)}
            unoptimized
            onClick={() => undefined}
          />
        </div>
      ) : null}
    </div>
  );
}
