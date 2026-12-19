import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";

export interface DesktopPageTitleProps {
  title: string;
  subtitle?: string;
}

/**
 * The charcoal title band of the Figma desktop frames (FAQs, How to participate), sitting right under the header
 * with a 32px rounded bottom. Mobile shows the same title in its header instead, so this renders at md and up only.
 */
export function DesktopPageTitle({ title, subtitle }: DesktopPageTitleProps) {
  return (
    <div className="hidden rounded-b-[32px] bg-charcoal pt-3 pb-10 text-white md:block">
      <Container>
        <Heading as="h1" size="md" className="text-[28px] leading-[1.2] tracking-[0.045em] text-white sm:text-[28px]">
          {title}
        </Heading>
        {subtitle && <p className="mt-[5px] text-sm leading-[1.5] text-white/80">{subtitle}</p>}
      </Container>
    </div>
  );
}
