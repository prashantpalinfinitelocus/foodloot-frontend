"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { LegalFooter } from "@/components/common/legal-footer";
import { CloseIcon } from "@/components/icons";
import { cn } from "@/lib/utils/cn";

import { POPUP_SCALE, POPUP_ZOOM } from "./popup-scale";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  labelledBy?: string;
  showClose?: boolean;
  className?: string;
  /** Classes for the `<dialog>` itself, e.g. to place a desktop pop-up where its Figma frame has it. */
  dialogClassName?: string;
  /** Classes for the phone sheet's drag handle. */
  handleClassName?: string;
  /** Classes for the close button (with `showClose`). */
  closeClassName?: string;
}

export function Sheet({ open, onClose, children, labelledBy, showClose = false, className, dialogClassName, handleClassName, closeClassName }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // showModal() focuses the first button, which then shows its keyboard ring as if it were picked. Focus the
      // dialog itself instead: Tab still moves into it, and nothing looks selected before the user acts.
      dialog.focus({ preventScroll: true });
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-visible bg-transparent p-0 text-ink outline-none backdrop:bg-black/55",
        "sm:m-auto sm:max-w-md",
        // Figma desktop pop-ups: a 480px card on a 60% scrim.
        "md:max-w-[calc(480px*var(--pz))] md:backdrop:bg-black/60",
        POPUP_SCALE,
        dialogClassName,
      )}
    >
      {open && (
        <>
        <div
          className={cn(
            POPUP_ZOOM,
            // Phones: the legal strip below takes the screen's bottom safe area, so the card leaves none.
            "max-sm:[--safe-bottom:0px]",
            "relative max-h-[calc(90dvh-11px-env(safe-area-inset-bottom,0px))] animate-pop-bottom overflow-y-auto rounded-t-[28px] bg-white px-5 pt-3 pb-[calc(1.5rem+var(--safe-bottom))] shadow-2xl sm:animate-fade-up sm:rounded-[28px] sm:px-6 sm:pb-6",
            className,
          )}
        >
          <span aria-hidden="true" className={cn("mx-auto mb-4 block h-1.5 w-10 rounded-full bg-line sm:hidden", handleClassName)} />
          {showClose && (
            <button
              type="button"
              onClick={onClose}
              // Centred on the sheet's title line: below the grab handle on phones, at the card's top padding from sm up.
              className={cn(
                "absolute top-8 right-5 grid size-10 place-items-center rounded-full bg-surface text-ink hover:bg-line focus-visible:outline-2 focus-visible:outline-ink sm:top-3 sm:right-6",
                closeClassName,
              )}
            >
              <CloseIcon className="size-5" />
              <span className="sr-only">Close</span>
            </button>
          )}
          {children}
        </div>
        <LegalFooter className="animate-pop-bottom pb-[calc(1px+var(--safe-bottom))] sm:hidden" />
        </>
      )}
    </dialog>
  );
}
