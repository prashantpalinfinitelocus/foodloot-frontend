import { publicEnv } from "./env.public";

export const siteConfig = {
  name: "Coke Food Loot",
  description:
    "Enter the unique code from your Coca-Cola pack, collect Points and redeem food rewards.",
  url: publicEnv.siteUrl,
  locale: "en",
  numberLocale: "en-IN",
  dialCode: "+91",
} as const;
