import type { FeaturedBrand } from "@/constants/campaign";
import { cn } from "@/lib/utils/cn";

import { BrandCard } from "./brand-card";

export interface BrandRowProps {
  brands: readonly FeaturedBrand[];
  className?: string;
}

export function BrandRow({ brands, className }: BrandRowProps) {
  return (
    <ul className={cn(
        // One row that scrolls sideways when there are more than three partners, so it never wraps out of its card.
        "flex snap-x gap-3 overflow-x-auto overscroll-x-contain pb-1 [scrollbar-width:none] md:w-[411px] md:gap-[15px] [&::-webkit-scrollbar]:hidden",
        className,
      )}>
      {brands.map((brand, index) => (
        <li
          key={brand.id}
          className="w-[calc((100%-1.5rem)/3)] shrink-0 snap-start animate-fade-up md:w-[127px]"
          style={{ animationDelay: `${150 + index * 50}ms` }}
        >
          <BrandCard brand={brand} />
        </li>
      ))}
    </ul>
  );
}
