import { ViewButton } from "@/components/common/app-view";
import { CodeLabelSample } from "@/components/common/brand/code-label-sample";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { DesktopPageTitle } from "@/components/features/support/desktop-page-title";
import { CAMPAIGN } from "@/constants/campaign";
import { VIEWS } from "@/constants/views";
import { setCodeEntryPoint } from "@/lib/analytics/visit";

import { NumberedStep } from "./numbered-step";
import { RewardTiers } from "./reward-tiers";
import { StepIcon } from "./step-icon";

export interface HowToParticipateProps {
  hideActions?: boolean;
}

export function HowToParticipate({ hideActions = false }: HowToParticipateProps) {
  return (
    <div className="flex flex-1 flex-col pt-2 pb-[49px] sm:py-10 md:pt-0 md:pb-0">
      <DesktopPageTitle title={VIEWS.howToParticipate.title ?? "How to participate"} subtitle={VIEWS.howToParticipate.subtitle} />
      <Container width="narrow" className="flex flex-1 flex-col gap-7 md:max-w-[1168px] md:gap-[15px] md:pt-12">
        <div className="flex flex-col gap-3 md:gap-[15px]">
          <section aria-label="Steps">
            <ol className="flex flex-col gap-2 md:gap-2.5">
              {CAMPAIGN.steps.map((step, index) => (
                <NumberedStep
                  key={step.title}
                  number={index + 1}
                  title={step.title}
                  description={step.description}
                  icon={<StepIcon icon={step.icon} />}
                >
                  {index === 0 && <CodeLabelSample sampleCode={CAMPAIGN.uniqueCode.sample} className="md:w-[429px]" />}
                </NumberedStep>
              ))}
            </ol>
          </section>
          <RewardTiers tiers={CAMPAIGN.rewardTiers} />
        </div>

        {!hideActions && (
          <ViewButton
            view="enterCode"
            cta="enter_unique_code"
            onClick={() => setCodeEntryPoint("how_to_participate")}
            className={buttonVariants({
              size: "lg",
              fullWidth: true,
              className:
                "mt-auto h-[60px] rounded-2xl text-base tracking-[0.06em] shadow-[0_5px_0_0_#6e0005] md:mx-auto md:mt-0 md:w-[360px]",
            })}
          >
            Enter unique code
          </ViewButton>
        )}
      </Container>
    </div>
  );
}
