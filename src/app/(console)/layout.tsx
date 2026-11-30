import type { ReactNode } from "react";
import { AdminAppShell } from "@/components/AdminAppShell";
import { AdminSessionProvider } from "@/components/AdminSessionProvider";

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <AdminSessionProvider>
      <AdminAppShell>{children}</AdminAppShell>
    </AdminSessionProvider>
  );
}