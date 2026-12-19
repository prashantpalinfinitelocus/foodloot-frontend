import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

// Figma: 16px button labels sit on a 22.4px line (1.4), 12px ones on 18px (1.5).
const base =
  "relative inline-flex select-none items-center whitespace-nowrap justify-center gap-2 font-bold uppercase leading-[1.4] tracking-[0.06em] transition-[background-color,box-shadow,transform,color] duration-150 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-ink disabled:pointer-events-none aria-disabled:pointer-events-none";

const variants = {
  primary:
    "bg-brand text-white shadow-press hover:bg-brand-hover active:translate-y-0.5 active:shadow-none disabled:bg-disabled disabled:text-subtle disabled:shadow-none",
  dark: "bg-ink text-white shadow-press-dark hover:bg-charcoal-soft active:translate-y-0.5 active:shadow-none disabled:bg-disabled disabled:text-subtle disabled:shadow-none",
  secondary:
    "border-2 border-ink/15 bg-white text-ink hover:border-ink/30 hover:bg-surface disabled:text-subtle",
  ghost: "text-ink underline-offset-4 hover:underline disabled:text-subtle",
} as const;

const sizes = {
  sm: "h-10 rounded-xl px-4 text-xs leading-[1.5]",
  md: "h-12 rounded-xl px-6 text-sm",
  lg: "h-14 rounded-2xl px-8 text-base",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

export function buttonVariants({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    base,
    variants[variant],
    sizes[size],
    fullWidth && "w-full",
    className,
  );
}

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    Omit<ButtonStyleOptions, "className"> {
  loading?: boolean;
  loadingText?: string;
}

export function Button({
  variant,
  size,
  fullWidth,
  loading = false,
  loadingText,
  className,
  type = "button",
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      className={buttonVariants({ variant, size, fullWidth, className })}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
        />
      )}
      {loading && loadingText ? loadingText : children}
    </button>
  );
}
