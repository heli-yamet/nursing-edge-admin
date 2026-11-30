import type { Metadata } from "next";
import { ManualAccessPageContent } from "@/components/ManualAccessPageContent";

export const metadata: Metadata = {
  title: "Access grants",
};

export default function ManualAccessPage() {
  return <ManualAccessPageContent />;
}