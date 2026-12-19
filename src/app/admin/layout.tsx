import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AdminToastProvider } from "@/components/admin/toast";

import "./admin.css";

export const metadata: Metadata = {
  title: { default: "Food Loot admin", template: "%s | Food Loot admin" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-root">
      <AdminToastProvider>{children}</AdminToastProvider>
    </div>
  );
}
