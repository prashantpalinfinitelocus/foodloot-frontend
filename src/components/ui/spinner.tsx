import { cn } from "@/lib/utils/cn";

export interface SpinnerProps {
  className?: string;
  label?: string;
}

export function Spinner({ className, label = "Loading" }: SpinnerProps) {
  return (
    <span role="status" className="inline-flex items-center">
      <span
        aria-hidden="true"
        className={cn(
          "size-8 animate-spin rounded-full border-2 border-foreground/15 border-t-foreground motion-reduce:animate-none",
          className,
        )}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
