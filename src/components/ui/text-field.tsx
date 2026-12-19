import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";

import { cn } from "@/lib/utils/cn";

import { FieldMessage } from "./field-message";

const sizes = {
  md: { box: "h-14 border-[1.5px]", input: "text-base" },
  lg: {
    box: "h-16 border-2",
    input:
      "text-center text-2xl font-semibold tracking-[0.06em] placeholder:text-lg sm:placeholder:text-xl",
  },
} as const;

export interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> {
  ref?: Ref<HTMLInputElement>;
  label?: ReactNode;
  prefix?: ReactNode;
  error?: ReactNode;
  invalid?: boolean;
  hint?: ReactNode;
  size?: keyof typeof sizes;
  containerClassName?: string;
}

export function TextField({
  ref,
  id,
  label,
  prefix,
  error,
  invalid = false,
  hint,
  size = "md",
  className,
  containerClassName,
  disabled,
  readOnly,
  ...props
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const muted = disabled || readOnly;
  const isInvalid = Boolean(error) || invalid;

  return (
    <div className={cn("flex flex-col gap-1", containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className={cn(
            "text-xs leading-[1.5] font-semibold uppercase tracking-[0.06em]",
            muted ? "text-subtle" : "text-muted",
          )}
        >
          {label}
        </label>
      )}
      <div
        className={cn(
          "flex items-center rounded-2xl bg-white px-4 transition-colors",
          isInvalid
            ? "border-brand"
            : disabled
              ? "border-transparent bg-surface"
              : readOnly
                ? "border-[#e6e6e6]"
                : "border-[#e6e6e6] hover:border-ink/40 focus-within:border-ink focus-within:hover:border-ink",
          sizes[size].box,
        )}
      >
        {prefix && (
          <span className="mr-2 flex h-[22px] items-center border-r border-[#e6e6e6] pr-2 text-base leading-[1.4] font-semibold text-ink">
            {prefix}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={isInvalid || undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={cn(
            "h-full w-full min-w-0 bg-transparent font-semibold text-ink caret-brand outline-none",
            "placeholder:font-normal placeholder:tracking-normal placeholder:text-subtle disabled:text-subtle",
            sizes[size].input,
            muted && "text-muted",
            className,
          )}
          {...props}
        />
      </div>
      {error ? (
        <FieldMessage id={messageId}>{error}</FieldMessage>
      ) : (
        hint && (
          <p id={messageId} className="text-sm text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
