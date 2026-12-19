import { redirect } from "next/navigation";

import { PRIVACY_POLICY_URL } from "@/constants/legal/routes";

/** The Privacy Policy lives on Coca-Cola's Data Trust Center; this old address sends people there. */
export default function PrivacyPolicyPage(): never {
  redirect(PRIVACY_POLICY_URL);
}
