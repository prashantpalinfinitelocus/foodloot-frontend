"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { CloseIcon } from "@/components/icons";
import { useSettleAfterKeyboard } from "@/hooks/use-settle-after-keyboard";
import { cn } from "@/lib/utils/cn";

import { DIALOG_SCALE, POPUP_ZOOM } from "./popup-scale";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  labelledBy?: string;
  media?: ReactNode;
  backdropDecoration?: ReactNode;
  /** Pinned to the foot of the screen, over the dimmed page (the legal strip on phones). */
  footer?: ReactNode;
  hideClose?: boolean;
  closeLabel?: string;
  className?: string;
}

export function Dialog({
  open,
  onClose,
  children,
  labelledBy,
  media,
  backdropDecoration,
  footer,
  hideClose = false,
  closeLabel = "Close",
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // Before the effect that focuses the first field, so it notes where the page was without the keyboard.
  useSettleAfterKeyboard(open);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // showModal() focuses the first focusable element, the close button, and after typing that shows its
      // keyboard focus ring. Start on the first field instead, or on the dialog itself when there is none.
      const field = dialog.querySelector<HTMLElement>("input:not([disabled]), textarea:not([disabled]), select:not([disabled])");
      (field ?? dialog).focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault();
        if (!hideClose) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !hideClose) onClose();
      }}
      className={cn(
        "m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-transparent p-0 text-ink outline-none backdrop:bg-black/70",
        // Figma: pop-ups dissolve in, 350ms ease-out.
        "open:animate-dissolve-dialog backdrop:animate-dissolve-dialog",
        "open:flex open:flex-col open:items-center",
        DIALOG_SCALE,
      )}
    >
      {open && (
        <>
          {backdropDecoration && (
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-visible">
              {backdropDecoration}
            </div>
          )}

          <div
            className="flex w-full flex-1 items-center justify-center px-4 py-6 sm:px-6"
            onClick={(event) => {
              if (event.target === event.currentTarget && !hideClose) onClose();
            }}
          >
            <div
              className={cn(
                POPUP_ZOOM,
                "relative w-full max-w-md rounded-[28px] bg-white px-6 pb-12 shadow-2xl sm:px-8 sm:pb-8",
                media ? "mt-24 pt-20" : "pt-12",
                className,
              )}
            >
              {media && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 -top-27 flex h-48 justify-center overflow-visible"
                >
                  {media}
                </div>
              )}
              {!hideClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="absolute top-2 right-2 grid size-10 place-items-center text-ink transition-colors hover:text-ink/70 focus-visible:outline-2 focus-visible:outline-ink"
                >
                  <CloseIcon />
                  <span className="sr-only">{closeLabel}</span>
                </button>
              )}
              {children}
            </div>
          </div>
          {footer && <div className="sticky bottom-0 z-10 w-full shrink-0">{footer}</div>}
        </>
      )}
    </dialog>
  );
}
