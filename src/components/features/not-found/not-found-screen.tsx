"use client";

import { ViewButton } from "@/components/common/app-view";
import { buttonVariants } from "@/components/ui/button";

import { MissingState } from "./missing-state";

/** An address that isn't a page, shown inside the app: its header, menu and nav stay, with the way on below. */
export function NotFoundScreen() {
  return (
    <MissingState
      title="Page not found"
      description="This link doesn't lead anywhere. It may be mistyped, or the page has moved."
      action={
        <ViewButton view="home" cta="go_to_home" className={buttonVariants({ size: "lg", fullWidth: true })}>
          Go to Home
        </ViewButton>
      }
    />
  );
}
