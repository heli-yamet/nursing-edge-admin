import type { Metadata } from "next";
import { ManualAccessPageContent } from "@/components/ManualAccessPageContent";

export const metadata: Metadata = {
  title: "Accounts",
};

export default function AccountsPage() {
  return <ManualAccessPageContent />;
}