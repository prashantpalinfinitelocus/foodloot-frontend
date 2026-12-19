"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deletePartnerAction, savePartnerAction } from "@/actions/admin/partners.actions";
import { ADMIN_ROUTES } from "@/constants/admin";
import { slugify, validatePartner } from "@/lib/admin/partner-validation";
import type { AdminPartner } from "@/types/admin";

import { AdminButton } from "./button";
import { DeleteDialog } from "./delete-dialog";
import { AdminSwitch, Field, TextInput } from "./form";
import { ImageField } from "./image-field";
import { RewardCardPreview } from "./reward-card-preview";
import { useAdminToast } from "./toast";

/** Create or edit a partner: name, brand colour and logo (uploaded or linked), previewed on the user-site card. */
export function PartnerForm({ partner }: { partner?: AdminPartner }) {
  const router = useRouter();
  const toast = useAdminToast();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [name, setName] = useState(partner?.name ?? "");
  const [slug, setSlug] = useState(partner?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(partner));
  const [brandColor, setBrandColor] = useState(partner?.brandColor ?? "#e60012");
  const [logoUrl, setLogoUrl] = useState(partner?.logoUrl ?? "");
  const [orderUrl, setOrderUrl] = useState(partner?.orderUrl ?? "");
  const [active, setActive] = useState(partner?.active ?? true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const submit = () => {
    const values = { name, slug, brandColor, logoUrl, orderUrl, active, showLowStock: partner?.showLowStock ?? false };
    const check = validatePartner(values);
    setErrors(check.errors);
    if (!check.input) return;
    start(async () => {
      const result = await savePartnerAction(partner?.id, values);
      if (!result.ok) return toast.error(result.error.message);
      toast.success(partner ? "Partner saved" : "Partner created. Add its first reward next.");
      if (partner) router.refresh();
      else router.push(ADMIN_ROUTES.newReward);
    });
  };

  return (
    // Below 1024px the card preview goes under the form.
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex max-w-[640px] flex-col gap-6">
        <Field label="Name" htmlFor="partner-name" error={errors.name}>
          <TextInput
            id="partner-name"
            value={name}
            maxLength={120}
            invalid={Boolean(errors.name)}
            onChange={(e) => {
              setName(e.target.value);
              if (!slugEdited) setSlug(slugify(e.target.value));
            }}
          />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Short name for links" htmlFor="partner-slug" error={errors.slug} hint="Lowercase letters, numbers and dashes">
            <TextInput
              id="partner-slug"
              value={slug}
              invalid={Boolean(errors.slug)}
              onChange={(e) => {
                setSlug(e.target.value);
                setSlugEdited(true);
              }}
            />
          </Field>
          <Field label="Brand colour" htmlFor="partner-color" error={errors.brandColor} hint="Shown behind a card with no picture">
            <div className="flex items-center gap-2">
              <input aria-label="Pick a brand colour" type="color" value={/^#[0-9a-f]{6}$/i.test(brandColor) ? brandColor : "#6b6b6b"} onChange={(e) => setBrandColor(e.target.value)} className="size-12 shrink-0 cursor-pointer rounded-xl border border-(--a-line) bg-white p-1" />
              <TextInput id="partner-color" value={brandColor} invalid={Boolean(errors.brandColor)} onChange={(e) => setBrandColor(e.target.value)} />
            </div>
          </Field>
        </div>
        <ImageField id="partner-logo" label="Logo" value={logoUrl} onChange={setLogoUrl} error={errors.logoUrl} hint="Shown in a circle on every card. A square PNG, SVG or WebP on a clear background works best." />
        <Field label="Order link (optional)" htmlFor="partner-order" error={errors.orderUrl} hint="Opens from “Order on <partner>” on the voucher screen. Leave empty to hide the button.">
          <TextInput id="partner-order" inputMode="url" placeholder="https://" value={orderUrl} invalid={Boolean(errors.orderUrl)} onChange={(e) => setOrderUrl(e.target.value)} />
        </Field>
        <AdminSwitch checked={active} onChange={setActive} label="Active" description="Inactive partners can't get new rewards" />
        <div className="flex flex-wrap items-center gap-3">
          <AdminButton onClick={submit} loading={pending} className="min-w-40">
            {partner ? "Save changes" : "Create partner"}
          </AdminButton>
          <AdminButton variant="outline" onClick={() => router.push(ADMIN_ROUTES.rewards)}>
            Cancel
          </AdminButton>
          {partner ? (
            <AdminButton variant="ghost" className="ml-auto text-(--a-red)" onClick={() => setConfirmDelete(true)}>
              Delete partner
            </AdminButton>
          ) : null}
        </div>
      </div>
      <aside className="flex w-full max-w-[420px] flex-col gap-4 lg:sticky lg:top-3 lg:max-w-none">
        <p className="text-xs font-bold uppercase tracking-[0.72px] text-(--a-muted)">How users see it</p>
        <RewardCardPreview values={{ partnerName: name, logoUrl, imageUrl: "", offer: "Your reward offer", subtitle: "", tier: "bite", pointsCost: "500" }} />
      </aside>
      {partner ? (
        <DeleteDialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          title="Delete this partner?"
          description={`“${partner.name}” and its logo are removed. A partner that still has rewards can't be deleted.`}
          onDelete={() => deletePartnerAction(partner.id)}
          onDeleted={() => {
            toast.success("Partner deleted");
            router.push(ADMIN_ROUTES.rewards);
          }}
        />
      ) : null}
    </div>
  );
}
