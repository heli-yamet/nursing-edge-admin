import type { ReactNode } from "react";
import { AdminAppShell } from "@/components/AdminAppShell";
import { AdminSessionProvider } from "@/components/AdminSessionProvider";
import { LearnersDirectoryProvider } from "@/components/LearnersDirectoryProvider";

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <AdminSessionProvider>
      <LearnersDirectoryProvider>
        <AdminAppShell>{children}</AdminAppShell>
      </LearnersDirectoryProvider>
    </AdminSessionProvider>
  );
}