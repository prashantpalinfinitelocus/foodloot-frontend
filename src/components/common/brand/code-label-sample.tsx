import { cn } from "@/lib/utils/cn";

import { CocaColaLogo } from "./coca-cola-logo";

export interface CodeLabelSampleProps {
  sampleCode: string;
  caption?: string;
  className?: string;
}

/** A peeled-back promo label showing where the unique code is printed. */
export function CodeLabelSample({
  sampleCode,
  caption = "Behind the label",
  className,
}: CodeLabelSampleProps) {
  return (
    <figure
      className={cn(
        "relative flex h-16 items-stretch overflow-hidden rounded-lg bg-white [--label-radius:8px] md:h-20 md:rounded-[10px] md:[--label-radius:10px]",
        className,
      )}
    >
      {/* On narrow phones the label gives up width, so the code is never cut off. */}
      <div
        aria-hidden="true"
        className="relative flex min-w-0 shrink basis-[150px] items-center bg-brand pr-3 pl-4 md:basis-[187.5px] md:pl-5"
      >
        <CocaColaLogo className="h-auto w-full max-w-[104px] sm:h-auto md:max-w-[130px]" />
        <div className="absolute inset-y-0 left-full animate-label-settle bg-brand">
          <span
            className="absolute inset-y-0 left-full w-4 md:w-5"
            style={{ backgroundImage: "linear-gradient(90deg, #b80008 0%, #ff7373 55%, #6e0005 100%)" }}
          />
        </div>
      </div>
      <figcaption className="flex shrink-0 flex-col justify-center pr-2 pl-7 md:pl-[34.5px]">
        <span className="text-xs leading-[1.5] text-muted md:text-sm">{caption}</span>
        <span className="text-base leading-[1.4] font-bold tracking-[0.06em] whitespace-nowrap text-ink uppercase">
          {sampleCode}
        </span>
      </figcaption>
      {/* Drawn over the label, as in Figma: a CSS border would sit outside the red and leave a white gap. */}
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
        <rect
          className="h-[calc(100%-1.5px)] w-[calc(100%-1.5px)] fill-none stroke-disabled [rx:calc(var(--label-radius)-0.75px)] [stroke-dasharray:4] [stroke-width:1.5] [x:0.75px] [y:0.75px] md:h-[calc(100%-1.875px)] md:w-[calc(100%-1.875px)] md:[stroke-dasharray:5] md:[stroke-width:1.875] md:[x:0.9375px] md:[y:0.9375px]"
        />
      </svg>
    </figure>
  );
}
