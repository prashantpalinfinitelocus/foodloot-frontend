"use client";

import { useId, useLayoutEffect, useRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

import { formatDate } from "@/lib/admin/format";
import { cn } from "@/lib/utils/cn";

import { ChevronDownIcon } from "./icons";

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

export function Field({ label, hint, error, htmlFor, children, className }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={htmlFor} className="text-[13px] leading-4 text-(--a-muted)">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-[13px] leading-4 text-(--a-red)">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] leading-4 text-(--a-muted)">{hint}</p>
      ) : null}
    </div>
  );
}

/** Figma 03/04: 12px radius, hairline border, a soft lift. Inputs are 46px tall; selects and the brand heading are 40px. */
const CONTROL =
  "h-[46px] w-full rounded-xl border border-(--a-line) bg-white px-3 text-base text-(--a-ink) shadow-(--a-elev-1) placeholder:text-(--a-muted) focus:border-(--a-ink) focus:outline-none disabled:cursor-not-allowed read-only:cursor-default";

export function TextInput({ className, invalid, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input className={cn(CONTROL, invalid && "border-(--a-red)", className)} aria-invalid={invalid || undefined} {...rest} />;
}

/** Grows with its text, from one line (Figma 03: 44px) to as many as the copy needs. */
export function TextArea({ className, value, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return <textarea ref={ref} value={value} rows={rest.rows ?? 1} className={cn(CONTROL, "h-auto min-h-11 resize-none overflow-hidden py-[10px] leading-6", className)} {...rest} />;
}

export function SelectInput({ className, children, invalid, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <div className="relative">
      <select className={cn(CONTROL, "h-10 cursor-pointer appearance-none pr-10 disabled:cursor-not-allowed", invalid && "border-(--a-red)", className)} {...rest}>
        {children}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-(--a-ink)" size={16} />
    </div>
  );
}

/** A date shown as "1 Jan 2027 ⌄" (Figma 03). The native date input sits invisibly on top, so the picker, keyboard entry and form value are the browser's own. */
export function DateField({ id, value, onChange, invalid, placeholder = "Pick a date", className }: { id: string; value: string; onChange: (next: string) => void; invalid?: boolean; placeholder?: string; className?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className={cn(CONTROL, "relative flex items-center justify-between", invalid && "border-(--a-red)", className)}>
      <span className={cn("truncate", !value && "text-(--a-muted)")}>{value ? formatDate(`${value}T12:00:00+05:30`) : placeholder}</span>
      <ChevronDownIcon className="shrink-0 text-(--a-ink)" size={16} />
      <input
        ref={ref}
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onClick={() => ref.current?.showPicker?.()}
        aria-invalid={invalid || undefined}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </div>
  );
}

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function AdminSwitch({ checked, onChange, label, description, disabled }: SwitchProps) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col">
        <label htmlFor={id} className="text-base font-medium text-(--a-ink)">
          {label}
        </label>
        {description ? <span className="text-xs text-(--a-muted)">{description}</span> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50",
          checked ? "bg-(--a-red)" : "bg-[rgba(17,17,17,0.2)]",
        )}
      >
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", checked ? "left-[22px]" : "left-0.5")} />
      </button>
    </div>
  );
}

/** Multi-choice chips, used for the reward regions. */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string }[];
  value: T[];
  onChange: (next: T[]) => void;
  ariaLabel: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = value.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? value.filter((v) => v !== option.value) : [...value, option.value])}
            className={cn(
              "h-10 cursor-pointer rounded-xl border px-4 text-sm font-medium",
              on ? "border-(--a-ink) bg-(--a-ink) text-white" : "border-(--a-line) bg-white text-(--a-ink)",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
