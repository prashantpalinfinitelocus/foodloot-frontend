import type { AnchorHTMLAttributes } from "react";

export interface LegalLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "target" | "rel"> {
  href: string;
}

/**
 * A link to the campaign's T&C or Privacy Policy, (`CAMPAIGN.legal`), public pages of this site. They open
 * in a new tab so a half-filled form or the signed-in app stays where it was.
 */
export function LegalLink({ children, ...props }: LegalLinkProps) {
  return (
    <a target="_blank" rel="noopener noreferrer" {...props}>
      {children}{" "}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
