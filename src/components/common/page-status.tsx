import type { ReactNode } from "react";

export interface PageStatusProps {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  as?: "main" | "div";
}

export function PageStatus({
  eyebrow,
  title,
  description,
  actions,
  as: Tag = "main",
}: PageStatusProps) {
  return (
    <Tag className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      {eyebrow && (
        <p className="text-sm font-semibold tracking-wide text-foreground/60">
          {eyebrow}
        </p>
      )}
      <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
        {title}
      </h1>
      {description && (
        <p className="mt-4 max-w-md text-base text-foreground/70">
          {description}
        </p>
      )}
      {actions && (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {actions}
        </div>
      )}
    </Tag>
  );
}
