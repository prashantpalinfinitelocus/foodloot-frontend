import { LegalLink } from "@/components/common/legal-link";
import { CAMPAIGN } from "@/constants/campaign";
import { cn } from "@/lib/utils/cn";

/**
 * `strip` is the grey mobile strip. `desktop` is the Figma desktop footer: 56px, white, a #e8e8e8 hairline on
 * top, its two halves aligned to the 1120px content column.
 */
export function LegalFooter({ className, variant = "strip" }: { className?: string; variant?: "strip" | "desktop" }) {
  const { legal } = CAMPAIGN;

  return (
    <footer
      className={cn(
        "flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap leading-[1.5] text-black",
        variant === "strip"
          ? "bg-[#e5e5e5] px-5 py-px text-[6px] sm:gap-4 sm:px-4 sm:py-1.5 md:text-xs"
          : "h-14 shrink-0 gap-6 border-t border-[#e8e8e8] bg-white px-[max(1.5rem,calc((100%-1120px)/2))] text-xs",
        className,
      )}
    >
      <nav aria-label="Legal" className="flex shrink-0 items-center gap-[3px] sm:gap-2">
        <LegalLink href={legal.termsUrl} className="underline-offset-2 hover:underline">
          T&amp;C*
        </LegalLink>
        <span aria-hidden="true">|</span>
        <LegalLink href={legal.privacyUrl} className="underline underline-offset-2">
          Privacy Policy
        </LegalLink>
      </nav>
      <p className="flex min-w-0 items-center gap-1 uppercase sm:gap-1.5">
        <span
          aria-hidden="true"
          className="grid size-[5px] shrink-0 place-items-center border-[0.5px] border-[#00953b] sm:size-2.5 sm:border"
        >
          <span className="size-[2px] rounded-full bg-[#00953b] sm:size-1" />
        </span>
        <span className="truncate">{legal.trademarkNotice}</span>
      </p>
    </footer>
  );
}
