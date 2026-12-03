import type { Metadata } from "next";
import { ContentImportsWorkspace } from "@/components/ContentImportsWorkspace";

export const metadata: Metadata = {
  title: "Train",
};

export default function TrainContentPage() {
  return <ContentImportsWorkspace />;
}