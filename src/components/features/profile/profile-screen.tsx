"use client";

import { useId, useState, type FormEvent } from "react";

import { TasteCard } from "./taste-card";

import { useAppData } from "@/components/common/app-data";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { FieldMessage } from "@/components/ui/field-message";
import { Heading } from "@/components/ui/heading";
import { TextField } from "@/components/ui/text-field";
import { Toast, useToast } from "@/components/ui/toast";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils/cn";
import { formatMobile } from "@/lib/utils/format";
import { haptic } from "@/lib/utils/haptics";
import { onlyDigits, profileErrors, type ProfileErrors } from "@/lib/utils/validation";
import type { ProfileInput } from "@/types/auth";

/** Desktop: 14px labels and values, as in the Figma desktop form. */
/** 14px fields for a mouse only: iPads and iPhones zoom the page in on tapping a field with text under 16px. */
const desktopField = { containerClassName: "md:[&>label]:text-sm md:[&>label]:leading-[21px]", className: "md:pointer-fine:text-sm" };

export function ProfileScreen() {
  const { user, updateProfile } = useAppData();
  const addressId = useId();
  const detailsId = useId();
  const toast = useToast();

  const [form, setForm] = useState<Required<Omit<ProfileInput, "state">>>({
    name: user.name,
    email: user.email ?? "",
    address: user.address ?? "",
    city: user.city ?? "",
    pinCode: user.pinCode ?? "",
  });
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // One section is open at a time: the details form (Figma 17b) or the taste questions.
  const [openSection, setOpenSection] = useState<"details" | "taste" | null>("details");
  const detailsOpen = openSection === "details";

  const set = (field: keyof ProfileInput) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (field in errors) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const dirty =
    form.name !== user.name ||
    form.email !== (user.email ?? "") ||
    form.address !== (user.address ?? "") ||
    form.city !== (user.city ?? "") ||
    form.pinCode !== (user.pinCode ?? "");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const found = profileErrors(form);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) {
      haptic("error");
      return;
    }

    setSaving(true);
    const result = await updateProfile(form);
    setSaving(false);
    if (result.ok) {
      haptic("success");
      toast.show("Profile saved");
    } else {
      haptic("error");
      setErrors(result.fieldErrors ?? {});
      setFormError(result.message);
    }
  };

  return (
    <Container width="narrow" className="flex-1 pt-[5px] pb-6 md:max-w-[528px] md:pt-12 md:pb-0">
      <Heading as="h1" size="md" className="leading-[1.2] tracking-[0.045em] text-brand md:text-[28px]">
        My profile
      </Heading>
      <p className="mt-1 text-base leading-[1.4] text-muted">So your rewards reach the right person.</p>

      <div className="mt-6 border-y-[1.5px] border-[#e6e6e6] md:mt-7">
        <button
          type="button"
          aria-expanded={detailsOpen}
          aria-controls={detailsId}
          onClick={() => setOpenSection(detailsOpen ? null : "details")}
          className="flex w-full items-center gap-3 py-3.5 text-left"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-sm font-bold tracking-[0.06em] text-ink uppercase">Your details</span>
            <span className="truncate text-xs font-medium text-muted">
              {detailsOpen ? "Name, number and where to send rewards" : `${user.name} · ${siteConfig.dialCode} ${formatMobile(user.mobile)}`}
            </span>
          </span>
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-surface text-ink">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className={cn("transition-transform", detailsOpen && "rotate-180")}>
              <path d="M2 5l5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
      </div>

      <form id={detailsId} hidden={!detailsOpen} noValidate onSubmit={submit} className="mt-4 flex flex-col gap-4 md:gap-[18px]">
        <TextField
          {...desktopField}
          label="Your name*"
          autoComplete="name"
          required
          maxLength={60}
          value={form.name}
          onChange={(event) => set("name")(event.target.value)}
          error={errors.name}
        />
        <TextField
          {...desktopField}
          label="Mobile number"
          prefix={siteConfig.dialCode}
          value={formatMobile(user.mobile)}
          readOnly
          tabIndex={-1}
          aria-description="This is your login, so it can't be changed."
        />
        <TextField
          {...desktopField}
          label="Email (optional)"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="name@email.com"
          value={form.email}
          onChange={(event) => set("email")(event.target.value)}
          error={errors.email}
        />

        <div className="flex flex-col gap-1">
          <label
            htmlFor={addressId}
            className="text-xs leading-[1.5] font-semibold tracking-[0.06em] text-muted uppercase md:text-sm md:leading-[21px]"
          >
            Address (optional)
          </label>
          <textarea
            id={addressId}
            rows={2}
            maxLength={200}
            autoComplete="street-address"
            value={form.address}
            onChange={(event) => set("address")(event.target.value)}
            className={cn(
              "min-h-[67px] resize-none rounded-2xl border-[1.5px] border-[#e6e6e6] bg-white px-4 py-3 text-base leading-5 font-semibold text-ink caret-brand outline-none transition-colors",
              "placeholder:text-subtle hover:border-ink/40 focus:border-ink md:pointer-fine:text-sm",
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <TextField
            {...desktopField}
            label="City (optional)"
            autoComplete="address-level2"
            maxLength={60}
            value={form.city}
            onChange={(event) => set("city")(event.target.value)}
          />
          <TextField
            {...desktopField}
            label="PIN code (optional)"
            inputMode="numeric"
            autoComplete="postal-code"
            value={form.pinCode}
            onChange={(event) => set("pinCode")(onlyDigits(event.target.value).slice(0, 6))}
            error={errors.pinCode}
          />
        </div>

        {formError && <FieldMessage>{formError}</FieldMessage>}

        <Button type="submit" size="lg" fullWidth loading={saving} loadingText="Saving" disabled={!dirty && !saving} className="mt-[17px] md:mt-2.5">
          Save changes
        </Button>
      </form>

      <div className="mt-6 pb-6">
        <TasteCard open={openSection === "taste"} onToggle={() => setOpenSection(openSection === "taste" ? null : "taste")} />
      </div>

      <Toast message={toast.message} />
    </Container>
  );
}
