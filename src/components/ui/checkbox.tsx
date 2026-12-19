import { useId, type InputHTMLAttributes, type ReactNode } from "react";

import { CheckIcon } from "@/components/icons";
import { cn } from "@/lib/utils/cn";

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: ReactNode;
  error?: boolean;
}

export function Checkbox({
  id,
  label,
  error,
  className,
  ...props
}: CheckboxProps) {
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <div className={cn("flex items-start gap-3", className)}>
      <span className="relative mt-0.5 grid size-6 shrink-0 place-items-center">
        <input
          id={inputId}
          type="checkbox"
          aria-invalid={error || undefined}
          className={cn(
            "peer size-6 cursor-pointer appearance-none rounded-md border-2 border-ink/40 bg-white transition-colors",
            "checked:border-brand checked:bg-brand",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
            error && "border-brand",
          )}
          {...props}
        />
        <CheckIcon className="pointer-events-none absolute size-4 text-white opacity-0 peer-checked:opacity-100" />
      </span>
      <label htmlFor={inputId} className="cursor-pointer text-sm leading-snug text-ink">
        {label}
      </label>
    </div>
  );
}
