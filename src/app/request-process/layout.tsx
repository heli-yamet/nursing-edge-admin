import type { ReactNode } from "react";
import { AdminSessionProvider } from "@/components/AdminSessionProvider";

export default function RequestProcessLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <AdminSessionProvider>{children}</AdminSessionProvider>;
}