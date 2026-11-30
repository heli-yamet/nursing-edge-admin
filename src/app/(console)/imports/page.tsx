import type { Metadata } from "next";
import { ContentImportsWorkspace } from "@/components/ContentImportsWorkspace";

export const metadata: Metadata = {
  title: "Content imports",
};

export default function ContentImportsPage() {
  return <ContentImportsWorkspace />;
}