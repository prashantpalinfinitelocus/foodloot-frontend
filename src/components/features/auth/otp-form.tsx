"use client";

import { useState, useTransition, type FormEvent } from "react";

import { requestOtpAction, verifyOtpAction } from "@/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { OtpInput } from "@/components/ui/otp-input";
import { siteConfig } from "@/config/site";
import { AUTH_COPY } from "@/constants/auth";
import { useCountdown } from "@/hooks/use-countdown";
import { trackOtpFailed, trackOtpRequestFailed, trackOtpVerified } from "@/lib/analytics/auth";
import { trackEvent } from "@/lib/analytics/gtag";
import { formatCountdown, formatMobile } from "@/lib/utils/format";
import { haptic } from "@/lib/utils/haptics";
import { startOtpCooldown } from "@/lib/utils/otp-cooldown";
import { OTP_LENGTH } from "@/lib/utils/validation";

import { dialogHeading, linkButton } from "./auth-styles";

export interface OtpFormProps {
  headingId: string;
  mobile: string;
  resendAfterSeconds: number;
  /** Logging in again from the logged-out screen. */
  relogin?: boolean;
  onEditMobile: () => void;
  onVerified: (isNewUser: boolean) => void;
  /** Told when a wrong or expired code is shown or cleared: the pop-up's bubbles rearrange for it (Figma 02b). */
  onErrorChange?: (hasError: boolean) => void;
}

export function OtpForm({
  headingId,
  mobile,
  resendAfterSeconds,
  relogin = false,
  onEditMobile,
  onVerified,
  onErrorChange,
}: OtpFormProps) {
  const [otp, setOtp] = useState("");
  const [error, setErrorState] = useState<string | null>(null);
  const setError = (message: string | null) => {
    setErrorState(message);
    onErrorChange?.(message !== null);
  };
  const [verifying, startVerify] = useTransition();
  const [resending, startResend] = useTransition();
  const { remaining, isDone, restart } = useCountdown(resendAfterSeconds);

  const verify = (code: string) => {
    if (code.length !== OTP_LENGTH || verifying) return;
    setError(null);
    startVerify(async () => {
      const result = await verifyOtpAction(mobile, code, relogin);
      if (result.ok) {
        haptic("success");
        trackOtpVerified(result.data);
        onVerified(result.data.isNewUser);
      } else {
        haptic("error");
        trackOtpFailed(result.error.code);
        setError(result.error.message);
      }
    });
  };

  const resend = () => {
    haptic("tap");
    startResend(async () => {
      const result = await requestOtpAction(mobile);
      if (result.ok) {
        trackEvent("otp_requested", { is_resend: true });
        setOtp("");
        setError(null);
        startOtpCooldown(mobile, result.data.resendAfterSeconds);
        restart(result.data.resendAfterSeconds);
      } else {
        trackOtpRequestFailed(result.error.code);
        setError(result.error.message);
        if (result.error.retryAfterSeconds) {
          startOtpCooldown(mobile, result.error.retryAfterSeconds);
          restart(result.error.retryAfterSeconds);
        }
      }
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    verify(otp);
  };

  const copy = AUTH_COPY.otp;
  const resendLabel = resending ? copy.resending : copy.resend;

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5 md:gap-[23px]">
      <div className="flex flex-col gap-1 text-center">
        <Heading id={headingId} as="h2" className={dialogHeading}>
          {copy.title}
        </Heading>
        <p className="text-base leading-[1.4] text-muted">
          {copy.sentTo} {siteConfig.dialCode} {formatMobile(mobile)} ·{" "}
          <button type="button" onClick={onEditMobile} className={linkButton}>
            {copy.edit}
          </button>
        </p>
      </div>

      {/* Desktop (D-02): 55 × 64 cells 9.2px apart, 28px bold digits. */}
      <div className="md:[&_input]:max-w-[55px] md:[&_input]:text-[28px] md:[&_input]:font-bold md:[&>div]:gap-[9.2px]">
      <OtpInput
        value={otp}
        length={OTP_LENGTH}
        autoFocus
        error={Boolean(error)}
        disabled={verifying}
        describedBy="otp-status"
        onChange={(value) => {
          setOtp(value);
          if (error) setError(null);
        }}
        onComplete={verify}
      />
      </div>

      <div id="otp-status" className="text-center text-xs leading-[1.5] text-muted md:text-sm" aria-live="polite">
        {error ? (
          <div className="flex flex-col items-center gap-2 md:gap-[9.2px]">
            <p role="alert">{error}</p>
            <button type="button" onClick={resend} disabled={resending || !isDone} className={linkButton}>
              {isDone || resending ? (
                resendLabel
              ) : (
                <>
                  {copy.resendIn} <span className="tabular-nums">{formatCountdown(remaining)}</span>
                </>
              )}
            </button>
          </div>
        ) : isDone ? (
          <p>
            {copy.noCode}{" "}
            <button type="button" onClick={resend} disabled={resending} className={`${linkButton} ml-0.5`}>
              {resendLabel}
            </button>
          </p>
        ) : (
          <p>
            {copy.tryAgainIn} <span className="tabular-nums">{formatCountdown(remaining)}</span>
          </p>
        )}
      </div>

      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={verifying}
        loadingText={copy.verifying}
        disabled={otp.length !== OTP_LENGTH}
      >
        {copy.submit}
      </Button>
    </form>
  );
}
