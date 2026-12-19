/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/admin/login-form";
import { ADMIN_ROUTES } from "@/constants/admin";
import { readAdminToken } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Log in" };

export default async function AdminLoginPage() {
  if (await readAdminToken()) redirect(ADMIN_ROUTES.home);
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="flex w-[420px] max-w-full flex-col gap-8 rounded-3xl bg-white p-10 shadow-(--a-elev-1)">
        <div className="flex flex-col gap-3">
          <div className="w-fit rounded-xl bg-[#1c1c1c] px-4 py-3">
            <img src="/admin/coca-cola-logo.svg" alt="Coca-Cola" width={96} height={29} className="h-[29px] w-24" />
          </div>
          <h1 className="admin-title text-[32px] leading-tight">Food Loot admin</h1>
          <p className="text-base text-(--a-muted)">For the Infinite Locus programme team.</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
