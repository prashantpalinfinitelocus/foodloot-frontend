/** The PRD contacts, used when the CMS campaign entry has none or still holds the placeholder number. */
export const SUPPORT_DEFAULTS = { phone: "1800 208 2653", email: "indiahelpline@coca-cola.com" } as const;

/** A CMS phone that is empty, or 1800 followed only by zeros (1800-000-0000), is a placeholder. */
export const isPlaceholderPhone = (phone: string): boolean => /^(1800)?0*$/.test(phone.replace(/\D/g, ""));

/** A CMS email that is empty or still the seeded @foodloot placeholder is not the real helpline. */
export const isPlaceholderEmail = (email: string): boolean => !email.trim() || /@foodloot\./i.test(email);

export const SUPPORT = {
  phone: {
    note: "toll-free",
    hours: ["Mon–Sat : 9am–9pm", "Sun : 9am–6pm"],
  },
  email: {
    note: "We reply within a day",
  },
} as const;
