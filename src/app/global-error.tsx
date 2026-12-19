"use client";

import { useEffect } from "react";

import { PageStatus } from "@/components/common/page-status";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";

import "@/styles/globals.css";

interface GlobalErrorProps {
  error: unknown;
  retry: () => void;
}

export default function GlobalError({ error, retry }: GlobalErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang={siteConfig.locale} className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <title>{`Something went wrong | ${siteConfig.name}`}</title>
        <PageStatus
          eyebrow="Error"
          title="Something went wrong"
          description="The application failed to load. Please try again."
          actions={<Button onClick={() => retry()}>Try again</Button>}
        />
      </body>
    </html>
  );
}
