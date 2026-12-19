"use server";

import { getWallet } from "@/services/wallet.service";
import type { ActionResult } from "@/types/action";
import type { Wallet } from "@/types/wallet";

export async function getWalletAction(): Promise<ActionResult<Wallet, "SERVICE_ERROR">> {
  try {
    return { ok: true, data: await getWallet() };
  } catch {
    return { ok: false, error: { code: "SERVICE_ERROR", message: "We couldn't refresh your wallet." } };
  }
}
