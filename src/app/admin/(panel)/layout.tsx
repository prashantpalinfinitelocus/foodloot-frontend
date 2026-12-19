import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { AdminShell } from "@/components/admin/admin-shell";
import { AdminOptionsProvider } from "@/components/admin/options-context";
import { ADMIN_ROUTES } from "@/constants/admin";
import { requireAdminToken } from "@/lib/admin/session";
import { isApiError } from "@/lib/api/errors";
import { getAdminMe } from "@/services/admin/auth.service";
import { getAdminOptions } from "@/services/admin/options.service";
import type { AdminUser } from "@/types/admin";

export default async function AdminPanelLayout({ children }: { children: ReactNode }) {
  await requireAdminToken();
  let admin: AdminUser;
  try {
    admin = await getAdminMe();
  } catch (error) {
    // Through the route that clears the rejected token: the login page would send it straight back here.
    if (isApiError(error) && error.isUnauthorized) redirect(ADMIN_ROUTES.sessionExpired);
    throw error;
  }
  const options = await getAdminOptions();
  return (
    <AdminOptionsProvider options={options}>
      <AdminShell admin={admin} now={new Date()}>
        {children}
      </AdminShell>
    </AdminOptionsProvider>
  );
}
