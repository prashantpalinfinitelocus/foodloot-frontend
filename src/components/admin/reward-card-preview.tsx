"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ADMIN_ROUTES } from "@/constants/admin";
import { PREVIEW_DATA, PREVIEW_FRAME, PREVIEW_READY, type CardPreviewData, type PreviewMode } from "@/lib/admin/card-preview";

import { cn } from "@/lib/utils/cn";

import { ButtonTabs } from "./tabs";

export type CardPreviewValues = Omit<CardPreviewData, "mode">;

/**
 * The live preview: the user site's own reward card (OfferCardFace) rendered in a frame at a real mobile
 * or desktop viewport, fed from the form as it changes.
 */
export function RewardCardPreview({ values, initialMode = "mobile", showModes = true }: { values: CardPreviewValues; initialMode?: PreviewMode; showModes?: boolean }) {
  const [mode, setMode] = useState<PreviewMode>(initialMode);
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef<CardPreviewData>({ ...values, mode });

  const send = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: PREVIEW_DATA, data: latest.current }, window.location.origin);
  }, []);

  // The frame announces itself once it is listening, so nothing is lost while it loads.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin === window.location.origin && event.source === frame.current?.contentWindow && (event.data as { type?: string } | null)?.type === PREVIEW_READY) send();
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [send]);

  const key = JSON.stringify([values, mode]);
  useEffect(() => {
    latest.current = { ...values, mode };
    send();
    // `key` stands for `values` and `mode`: re-send whenever any of them changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, send]);

  const size = PREVIEW_FRAME[mode];
  return (
    <div className="flex flex-col gap-3">
      {showModes ? (
        <ButtonTabs<PreviewMode>
          ariaLabel="Preview size"
          active={mode}
          onChange={setMode}
          items={[
            { key: "mobile", label: "Mobile" },
            { key: "desktop", label: "Desktop" },
          ]}
        />
      ) : null}
      {/* The desktop frame is wider than the sidebar, so it is centred and clipped: the card itself is never scaled. */}
      <div className={cn("relative w-full overflow-hidden bg-white", showModes && "rounded-3xl border border-(--a-line)")} style={{ height: size.height }}>
        <iframe
          ref={frame}
          title={`Reward card preview (${mode})`}
          src={ADMIN_ROUTES.cardPreview}
          onLoad={send}
          className="absolute left-1/2 top-0 -translate-x-1/2 border-0"
          style={{ width: size.width, height: size.height }}
        />
      </div>
    </div>
  );
}
