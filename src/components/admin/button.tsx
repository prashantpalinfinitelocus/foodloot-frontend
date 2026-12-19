import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

export type AdminButtonVariant = "primary" | "soft" | "outline" | "ghost" | "danger";

const BASE =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-xl font-medium leading-[1.5] transition-[filter,opacity] hover:brightness-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--a-red) disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTS: Record<AdminButtonVariant, string> = {
  primary:
    "bg-linear-to-b from-(--a-red-hi) to-(--a-red) px-4 py-3 text-base text-white shadow-(--a-button-raised) [box-shadow:var(--a-button-raised),inset_0_1px_0_rgba(255,255,255,0.16)]",
  soft: "bg-(--a-red-soft) px-4 py-3 text-base text-(--a-red)",
  outline:
    "h-10 border border-(--a-line) bg-white px-4 text-base text-(--a-ink) shadow-(--a-elev-1)",
  ghost: "px-4 py-3 text-base text-(--a-ink)",
  danger: "bg-(--a-red) px-4 py-3 text-base text-white",
};

/** "md" is the 48px list-row action; "sm" is the 40px button of headers and bars. */
const SIZES = { md: "", sm: "h-10 !py-0" } as const;

export interface AdminButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: keyof typeof SIZES;
  variant?: AdminButtonVariant;
  loading?: boolean;
  icon?: ReactNode;
}

export function AdminButton({ variant = "primary", size = "md", loading, icon, className, children, disabled, type = "button", ...rest }: AdminButtonProps) {
  return (
    <button type={type} className={cn(BASE, VARIANTS[variant], SIZES[size], className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {icon}
      {children}
    </button>
  );
}

export function AdminLinkButton({
  variant = "primary",
  size = "md",
  className,
  icon,
  children,
  ...rest
}: ComponentProps<typeof Link> & { variant?: AdminButtonVariant; size?: keyof typeof SIZES; icon?: ReactNode }) {
  return (
    <Link className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
