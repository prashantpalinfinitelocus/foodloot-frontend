"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

import { CloseIcon } from "./icons";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/** Modal on a native <dialog> (focus trap and Escape for free) with the admin scrim. */
export function Modal({ open, onClose, title, description, children, footer, className }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
      aria-label={title}
      className={cn(
        "m-auto w-[480px] max-w-[calc(100vw-32px)] rounded-3xl bg-white p-0 text-(--a-ink) shadow-[0_24px_64px_rgba(17,17,17,0.24)] backdrop:bg-[rgba(17,17,17,0.48)]",
        className,
      )}
    >
      {open ? (
        <div className="flex flex-col gap-6 p-5 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="text-2xl font-bold leading-tight">{title}</h2>
              {description ? <p className="text-base text-(--a-muted)">{description}</p> : null}
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-lg p-1 text-(--a-muted) hover:bg-(--a-fill)">
              <CloseIcon />
            </button>
          </div>
          {children}
          {footer ? <div className="flex flex-wrap justify-end gap-3">{footer}</div> : null}
        </div>
      ) : null}
    </dialog>
  );
}
