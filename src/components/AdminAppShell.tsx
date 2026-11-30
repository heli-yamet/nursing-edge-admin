"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AdminNav, type AdminNavItem } from "@/components/AdminNav";
import { DatabaseJobOverlay } from "@/components/DatabaseJobOverlay";
import { SkipToMain } from "@/components/SkipToMain";

const PATH_NAV: Record<string, AdminNavItem> = {
  "/dashboard": "dashboard",
  "/access": "access",
  "/learners": "learners",
  "/imports": "imports",
  "/database": "database",
  "/learning-evidence": "evidence",
  "/audit": "audit",
};

function navForPath(pathname: string): AdminNavItem {
  return PATH_NAV[pathname] ?? "dashboard";
}

export function AdminAppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "/dashboard";
  const current = navForPath(pathname);
  const fill = pathname === "/imports";

  const shell = (
    <>
      <SkipToMain />
      <AdminNav current={current} />
      <main
        id="main-content"
        tabIndex={-1}
        className={`mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-5 pt-6 sm:px-6 ${
          fill ? "min-h-0 gap-6 overflow-hidden pb-6" : "pb-16"
        }`}
      >
        {children}
      </main>
      <DatabaseJobOverlay />
    </>
  );

  if (!fill) {
    return shell;
  }
  return <div className="flex h-dvh flex-col overflow-hidden">{shell}</div>;
}