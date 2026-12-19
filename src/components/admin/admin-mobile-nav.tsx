"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

import { CloseIcon, MenuIcon } from "./icons";

/**
 * Below 1024px the sidebar doesn't fit beside the page, so it opens from a menu button as a drawer on the left (a
 * native <dialog>: focus stays inside, Escape closes it). It slides in and out (`.admin-drawer` in admin.css). Going to
 * another page closes it.
 */
export function AdminMobileNav({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    ref.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => ref.current?.showModal()}
        className="flex size-10 cursor-pointer items-center justify-center rounded-xl text-white hover:bg-(--a-on-dark-fill)"
      >
        <MenuIcon size={22} />
      </button>
      <dialog
        ref={ref}
        aria-label="Menu"
        onClick={(event) => {
          if (event.target === ref.current) ref.current?.close();
        }}
        className="admin-drawer m-0 h-dvh max-h-none w-[min(288px,calc(100vw-48px))] max-w-none bg-transparent p-3"
      >
        <div className="relative flex h-full flex-col gap-8 overflow-y-auto rounded-3xl bg-linear-to-b from-[#2b2b2b] to-[#1c1c1c] px-4 py-6">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => ref.current?.close()}
            className="absolute top-5 right-4 flex size-9 cursor-pointer items-center justify-center rounded-xl text-(--a-on-dark-2) hover:bg-(--a-on-dark-fill) hover:text-white"
          >
            <CloseIcon />
          </button>
          {children}
        </div>
      </dialog>
    </>
  );
}
