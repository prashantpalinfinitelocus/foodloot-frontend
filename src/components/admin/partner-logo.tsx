/* eslint-disable @next/next/no-img-element -- admin-entered logo links can be on any host */
import { cn } from "@/lib/utils/cn";

const SIZE = { sm: "size-8 text-sm", md: "size-12 text-lg", lg: "size-14 text-xl" } as const;

/**
 * A partner's logo in a round white badge. The coloured initial sits underneath, so a missing or
 * broken logo leaves the initial instead of an empty circle.
 */
export function PartnerLogo({ name, color, logoUrl, size = "md", className }: { name: string; color?: string; logoUrl?: string; size?: keyof typeof SIZE; className?: string }) {
  return (
    <span
      className={cn("relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold text-white shadow-(--a-elev-1)", SIZE[size], className)}
      style={{ backgroundColor: color || "#6b6b6b" }}
      aria-hidden
    >
      {name.slice(0, 1).toUpperCase()}
      {logoUrl ? <img src={logoUrl} alt="" className="absolute inset-0 size-full bg-white object-contain p-0.5" /> : null}
    </span>
  );
}
