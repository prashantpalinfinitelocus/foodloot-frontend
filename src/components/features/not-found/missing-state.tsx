"use client";

import { useLayoutEffect, type ReactNode } from "react";

import { useAppView } from "@/components/common/app-view";
import { EmptyState } from "@/components/common/empty-state";
import { SearchIcon } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

/**
 * Something the address names that isn't there: a page, a reward, a win. One layout for all of them, with the
 * not-found screen's header (logo, menu) and nav around it, whatever the page's own header would have been.
 */
export function MissingState({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  const { setMissing, back } = useAppView();
  useLayoutEffect(() => {
    setMissing(true);
    return () => setMissing(false);
  }, [setMissing]);

  return (
    <Container className="flex flex-1 flex-col justify-center py-16">
      <EmptyState
        icon={<SearchIcon className="size-11" />}
        title={title}
        description={description}
        action={
          <>
            {action}
            <button type="button" onClick={() => back()} className={buttonVariants({ variant: "secondary", size: "lg", fullWidth: true })}>
              Go back
            </button>
          </>
        }
      />
    </Container>
  );
}
