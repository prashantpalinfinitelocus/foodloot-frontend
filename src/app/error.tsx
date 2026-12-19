"use client";

import Link from "next/link";
import { useEffect } from "react";

import { PageStatus } from "@/components/common/page-status";
import { Button, buttonVariants } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error
      ? String((error as Error & { digest?: string }).digest ?? "")
      : "";

  return (
    <PageStatus
      eyebrow="Error"
      title="Something went wrong"
      description={
        <>
          An unexpected error occurred. Please try again.
          {digest && (
            <span className="mt-2 block font-mono text-xs text-foreground/50">
              Reference: {digest}
            </span>
          )}
        </>
      }
      actions={
        <>
          <Button onClick={() => retry()}>Try again</Button>
          <Link
            href={ROUTES.landing}
            className={buttonVariants({ variant: "secondary" })}
          >
            Back to home
          </Link>
        </>
      }
    />
  );
}
