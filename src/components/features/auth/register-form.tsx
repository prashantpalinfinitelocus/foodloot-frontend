"use client";

import { useState, useTransition, type FormEvent } from "react";

import { LegalLink } from "@/components/common/legal-link";
import { registerAction } from "@/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldMessage } from "@/components/ui/field-message";
import { Heading } from "@/components/ui/heading";
import { TextField } from "@/components/ui/text-field";
import { siteConfig } from "@/config/site";
import { AUTH_COPY } from "@/constants/auth";
import { CAMPAIGN } from "@/constants/campaign";
import { useSessionExpired } from "@/hooks/use-session-expired";
import { useTrackOnce } from "@/hooks/use-track-once";
import { trackEvent } from "@/lib/analytics/gtag";
import { formatMobile } from "@/lib/utils/format";
import { isValidName, NAME_INVALID } from "@/lib/utils/validation";

import { dialogHeading } from "./auth-styles";

export interface RegisterFormProps {
  headingId: string;
  mobile: string;
  onRegistered: () => void;
}

interface Errors {
  name?: string;
  terms?: string;
  form?: string;
}

const copy = AUTH_COPY.register;

/** Desktop (D-03): 14px labels 6.9px over 52px fields with 14px text. */
const DESKTOP_FIELD = "gap-1.5 md:gap-[6.9px] md:[&>label]:text-sm md:[&>div]:h-[52px]";

function FieldLabel({ children }: { children: string }) {
  return <span className="tracking-[0.06em] text-muted">{children}</span>;
}

export function RegisterForm({ headingId, mobile, onRegistered }: RegisterFormProps) {
  const [name, setName] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, startTransition] = useTransition();
  const onSessionExpired = useSessionExpired();

  useTrackOnce("shown", () => trackEvent("sign_up_start", {}));

  const validate = (): Errors => {
    const next: Errors = {};
    if (!name.trim()) next.name = copy.nameRequired;
    else if (!isValidName(name)) next.name = NAME_INVALID;
    if (!accepted) next.terms = copy.termsRequired;
    return next;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    startTransition(async () => {
      const result = await registerAction({ name, mobile, acceptedTerms: accepted });
      if (result.ok) {
        trackEvent("sign_up_completed", { consent_given: true });
        onRegistered();
      } else if (!onSessionExpired(result.error.code)) setErrors({ form: result.error.message });
    });
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 md:gap-[18.4px]">
      <Heading id={headingId} as="h2" className={dialogHeading}>
        {copy.title}
      </Heading>

      <TextField
        label={<FieldLabel>{copy.nameLabel}</FieldLabel>}
        name="name"
        autoComplete="given-name"
        autoFocus
        required
        maxLength={60}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          setErrors((prev) => (prev.name ? { ...prev, name: undefined } : prev));
        }}
        error={errors.name}
        containerClassName={DESKTOP_FIELD}
        className="font-semibold md:text-sm"
      />

      <TextField
        label={<FieldLabel>{copy.mobileLabel}</FieldLabel>}
        prefix={siteConfig.dialCode}
        value={formatMobile(mobile)}
        readOnly
        tabIndex={-1}
        containerClassName={`${DESKTOP_FIELD} opacity-60 md:[&>div>span]:text-sm`}
        className="font-semibold text-ink md:text-sm"
      />

      <div className="flex flex-col gap-2 py-1">
        <Checkbox
          checked={accepted}
          onChange={(event) => {
            setAccepted(event.target.checked);
            setErrors((prev) => (prev.terms ? { ...prev, terms: undefined } : prev));
          }}
          error={Boolean(errors.terms)}
          label={
            <span className="block text-xs leading-[1.5] md:max-w-[280px] md:text-sm">
              {copy.consentStart}{" "}
              <LegalLink href={CAMPAIGN.legal.termsUrl} className="font-semibold underline underline-offset-2">
                {copy.terms}
              </LegalLink>{" "}
              and{" "}
              <LegalLink href={CAMPAIGN.legal.privacyUrl} className="font-semibold underline underline-offset-2">
                {copy.privacy}
              </LegalLink>
            </span>
          }
        />
        {errors.terms && <FieldMessage>{errors.terms}</FieldMessage>}
      </div>

      {errors.form && <FieldMessage>{errors.form}</FieldMessage>}

      <Button type="submit" size="lg" fullWidth loading={pending} loadingText={copy.saving}>
        {copy.submit}
      </Button>
    </form>
  );
}
