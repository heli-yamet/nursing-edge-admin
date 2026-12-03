import type { Metadata } from "next";
import { OverviewPanel } from "@/components/OverviewPanel";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return <OverviewPanel />;
}