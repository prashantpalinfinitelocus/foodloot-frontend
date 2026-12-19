"use client";

import { useState, useTransition, type FormEvent } from "react";

import { requestOtpAction } from "@/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { TextField } from "@/components/ui/text-field";
import { siteConfig } from "@/config/site";
import { AUTH_COPY } from "@/constants/auth";
import { trackOtpRequestFailed } from "@/lib/analytics/auth";
import { trackEvent } from "@/lib/analytics/gtag";
import { formatMobile } from "@/lib/utils/format";
import { haptic } from "@/lib/utils/haptics";
import { otpCooldownLeft, startOtpCooldown } from "@/lib/utils/otp-cooldown";
import { isValidMobile, normalizeMobileInput } from "@/lib/utils/validation";

import { dialogHeading } from "./auth-styles";

export interface LoginFormProps {
  headingId: string;
  defaultMobile?: string;
  onOtpSent: (mobile: string, resendAfterSeconds: number) => void;
}

export function LoginForm({ headingId, defaultMobile = "", onOtpSent }: LoginFormProps) {
  const [mobile, setMobile] = useState(defaultMobile);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidMobile(mobile)) {
      haptic("error");
      setError(AUTH_COPY.login.invalidMobile);
      trackOtpRequestFailed("INVALID_MOBILE");
      return;
    }
    setError(null);
    // Back from "Edit" inside the resend wait: the OTP already sent is still good, so go back to its countdown
    // rather than asking for another (the backend allows one request per 30 seconds).
    const waiting = otpCooldownLeft(mobile);
    if (waiting > 0) {
      onOtpSent(mobile, waiting);
      return;
    }
    startTransition(async () => {
      const result = await requestOtpAction(mobile);
      if (result.ok) {
        trackEvent("otp_requested", { is_resend: false });
        startOtpCooldown(mobile, result.data.resendAfterSeconds);
        onOtpSent(mobile, result.data.resendAfterSeconds);
      }
      else {
        haptic("error");
        setError(result.error.message);
        trackOtpRequestFailed(result.error.code);
      }
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5 md:gap-[23px]">
      <Heading id={headingId} as="h2" className={dialogHeading}>
        {AUTH_COPY.login.title}
      </Heading>

      <TextField
        aria-label="Mobile number"
        prefix={siteConfig.dialCode}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        placeholder={AUTH_COPY.login.placeholder}
        autoFocus
        value={formatMobile(mobile)}
        onChange={(event) => {
          setMobile(normalizeMobileInput(event.target.value));
          if (error) setError(null);
        }}
        error={error}
        className="text-base font-semibold"
      />

      <Button
        type="submit"
        size="lg"
        fullWidth
        loading={pending}
        loadingText={AUTH_COPY.login.sending}
        disabled={mobile.length < 10}
      >
        {AUTH_COPY.login.submit}
      </Button>
    </form>
  );
}
