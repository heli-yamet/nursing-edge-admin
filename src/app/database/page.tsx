import type { Metadata } from "next";
import { AdminShell } from "@/components/AdminShell";
import { DatabaseBackupPanel } from "@/components/DatabaseBackupPanel";
import { requireAdmin } from "@/lib/admin-gate";

export const metadata: Metadata = {
  title: "Database",
};

export default async function DatabasePage() {
  await requireAdmin();

  return (
    <AdminShell current="database">
      <h1 className="text-2xl font-semibold text-[#163A59]">Database</h1>
      <p className="mt-2 max-w-2xl text-base text-[#4A5F73]">
        Back up and restore the MongoDB database configured on the learner API.
        Archives are stored privately in Vercel Blob under{" "}
        <span className="font-mono text-sm">backups/</span>.
      </p>
      <div className="mt-8">
        <DatabaseBackupPanel />
      </div>
    </AdminShell>
  );
}