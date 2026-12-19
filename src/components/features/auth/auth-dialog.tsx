"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { finishIntroAction } from "@/actions/auth.actions";
import { cn } from "@/lib/utils/cn";
import { FoodBubbles, type BubbleLayout } from "@/components/common/brand/food-bubbles";
import { LegalFooter } from "@/components/common/legal-footer";
import { Dialog } from "@/components/ui/dialog";
import { useAssets } from "@/components/common/assets-provider";
import { ROUTES } from "@/constants/routes";
import { useTrackOnce } from "@/hooks/use-track-once";
import { trackEvent } from "@/lib/analytics/gtag";
import { currentScreen } from "@/lib/analytics/visit";

import { LoginForm } from "./login-form";
import { introBottleSource, LoginIntro, type IntroOrigin } from "./login-intro";
import { OtpForm } from "./otp-form";
import { RegisterForm } from "./register-form";

export type AuthStep =
  | { name: "login" }
  | { name: "otp"; resendAfterSeconds: number }
  | { name: "register" };

export interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
  /** Step to open on; defaults to the mobile-number log-in. */
  initialStep?: AuthStep;
  initialMobile?: string;
  /** Opened from the logged-out screen: logging in goes to Home. */
  relogin?: boolean;
}

export function AuthDialog({ open, onClose, initialStep = { name: "login" }, initialMobile = "", relogin = false }: AuthDialogProps) {
  const assets = useAssets();
  const router = useRouter();
  const headingId = useId();
  const [step, setStep] = useState<AuthStep>(initialStep);
  const [mobile, setMobile] = useState(initialMobile);
  const [stepChanged, setStepChanged] = useState(false);
  const [otpError, setOtpError] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  const [introOrigin, setIntroOrigin] = useState<IntroOrigin | null>(null);
  const bottleRef = useRef<HTMLImageElement>(null);

  useTrackOnce(open ? "open" : null, () => {
    if (step.name === "login") trackEvent("login_popup_viewed", { source_screen: currentScreen() });
  });

  const finish = () => {
    const box = bottleRef.current?.getBoundingClientRect();
    setIntroOrigin(box ? { left: box.left, top: box.top, width: box.width, height: box.height } : null);
    setShowIntro(true);
  };

  const goHome = async () => {
    const intended = await finishIntroAction(relogin);
    router.replace(intended ?? ROUTES.landing);
    router.refresh();
  };

  const bubbleLayout: BubbleLayout =
    step.name === "login" ? "login" : step.name === "register" ? "signup" : otpError ? "otpError" : "otp";

  const close = () => {
    onClose();
    setStep({ name: "login" });
    setStepChanged(false);
    setOtpError(false);
    setMobile("");
  };

  const goToStep = (next: AuthStep) => {
    setStepChanged(true);
    setOtpError(false);
    setStep(next);
  };

  return (
    <>
    <Dialog
      open={open && !showIntro}
      onClose={close}
      labelledBy={headingId}
      // Phones: the legal strip stays readable at the foot of every pop-up; desktop has its own line on the landing.
      footer={<LegalFooter className="pb-[calc(1px+var(--safe-bottom))] md:hidden" />}
      media={
        <div className="relative flex h-full justify-center">
          <FoodBubbles layout={bubbleLayout} className="z-0" />
          {assets.bottle && (
            <Image
              ref={bottleRef}
              src={assets.bottle.src}
              width={assets.bottle.width}
              height={assets.bottle.height}
              alt=""
              {...introBottleSource(assets.bottle.src)}
              className={cn(
                "relative z-10 w-auto object-contain drop-shadow-[0_9px_9px_rgb(0_0_0/0.35)] transition-[height,margin] duration-250 ease-out",
                "md:drop-shadow-[0_10.7px_10.7px_rgb(51_0_0/0.45)]",
                // Phones: the same bottle on every step, its cap 100px above the card and its foot 18px over the title.
                // Desktop: 199px, its cap 121px above the card; 167px on Sign up (D-01, D-03).
                "mt-px h-[198px]",
                step.name === "register" ? "md:mt-[15px] md:h-[167px]" : "md:-mt-[13.5px] md:h-[199px]",
              )}
            />
          )}
        </div>
      }
      className={cn(
        "max-w-[345px] px-6 pb-6 sm:max-w-[400px] sm:px-8 sm:pb-8",
        // Desktop pop-up (D-01…D-03): a 480px card, 92px above the title for the bottle, 28px elsewhere. The
        // top margin leaves room for the bottle and bubbles so the whole group (179px over the card; 133px on
        // Sign up, whose bottle is smaller) sits centred on screen. Close is a 51px hit area 9px in.
        "md:max-w-[480px] md:rounded-[32px] md:px-[27.6px] md:pt-[92px] md:pb-[27.6px]",
        "md:shadow-[0_13.8px_36.8px_rgb(0_0_0/0.24)]",
        "md:[&>button]:top-[9px] md:[&>button]:right-[9px] md:[&>button]:size-[51px]",
        step.name === "register" ? "md:mt-[133px]" : "md:mt-[179px]",
      )}
    >
      <div key={step.name} className={stepChanged ? "animate-dissolve" : undefined}>
        {step.name === "login" && (
          <LoginForm
            key={mobile}
            headingId={headingId}
            defaultMobile={mobile}
            onOtpSent={(number, resendAfterSeconds) => {
              setMobile(number);
              goToStep({ name: "otp", resendAfterSeconds });
            }}
          />
        )}
        {step.name === "otp" && (
          <OtpForm
            headingId={headingId}
            mobile={mobile}
            resendAfterSeconds={step.resendAfterSeconds}
            relogin={relogin}
            onEditMobile={() => goToStep({ name: "login" })}
            onErrorChange={setOtpError}
            onVerified={(isNewUser) =>
              isNewUser ? goToStep({ name: "register" }) : finish()
            }
          />
        )}
        {step.name === "register" && (
          <RegisterForm headingId={headingId} mobile={mobile} onRegistered={finish} />
        )}
      </div>
    </Dialog>
    {/* Portalled to <body>: the landing's log-in bar is animated with a transform, which would
        otherwise trap this full-screen fixed overlay inside the bar. */}
    {showIntro && createPortal(<LoginIntro onDone={goHome} origin={introOrigin} />, document.body)}
    </>
  );
}
