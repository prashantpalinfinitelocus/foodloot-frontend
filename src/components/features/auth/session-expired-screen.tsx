"use client";

import Image from "next/image";

import { dismissSessionExpiredAction } from "@/actions/auth.actions";
import { CocaColaLogo } from "@/components/common/brand/coca-cola-logo";
import { LegalFooter } from "@/components/common/legal-footer";
import { ArrowLeftIcon } from "@/components/icons";
import { useAssets } from "@/components/common/assets-provider";
import { Container } from "@/components/ui/container";
import { AUTH_COPY } from "@/constants/auth";
import { useTrackOnce } from "@/hooks/use-track-once";
import { trackSessionExpired } from "@/lib/analytics/session";

import { LoginButton } from "./login-button";

const copy = AUTH_COPY.sessionExpired;

export function SessionExpiredScreen() {
  const assets = useAssets();
  useTrackOnce("shown", trackSessionExpired);
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      {/* Desktop (D-20): the 80px charcoal bar with only the logo; the way back is "Login again". */}
      <header className="hidden h-20 shrink-0 items-center bg-charcoal md:flex">
        <Container>
          <CocaColaLogo className="md:h-[37px]" />
        </Container>
      </header>
      <header className="px-3 pt-3 sm:px-5 sm:pt-5 md:hidden">
        <form action={dismissSessionExpiredAction}>
          <button
            type="submit"
            className="grid size-11 cursor-pointer place-items-center rounded-full text-ink transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-ink"
          >
            <ArrowLeftIcon />
            <span className="sr-only">{copy.back}</span>
          </button>
        </form>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-5 pb-7 text-center md:pt-12 md:pb-18">
        <div className="flex w-full max-w-md animate-fade-up flex-col gap-6 md:max-w-[480px] md:items-center md:gap-[30px]">
          <div className="flex flex-col items-center gap-4 md:gap-5">
            <div className="grid size-24 place-items-center rounded-full bg-[#f4f4f4] md:size-30 md:bg-[#f5f5f5]">
              {assets.lock && (
                <Image
                  src={assets.lock.src}
                  width={assets.lock.width}
                  height={assets.lock.height}
                  alt=""
                  className="size-14 md:size-[70px]"
                />
              )}
            </div>

            <div className="flex flex-col gap-1 md:gap-[5px]">
              <h1 className="text-xl leading-[1.2] font-bold text-ink uppercase md:text-2xl">{copy.title}</h1>
              <p className="mx-auto max-w-[16rem] text-xs leading-[1.5] text-muted md:max-w-[310px] md:text-sm">
                {copy.body}
              </p>
            </div>
          </div>

          <LoginButton relogin size="lg" fullWidth className="h-15 tracking-[0.02em] md:w-[353px]">
            {copy.action}
          </LoginButton>
        </div>
      </main>

      <LegalFooter className="border-t border-line md:hidden" />
      <LegalFooter variant="desktop" className="max-md:hidden" />
    </div>
  );
}
