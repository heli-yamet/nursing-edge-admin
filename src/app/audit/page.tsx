import type { Metadata } from "next";
import { AdminShell } from "@/components/AdminShell";
import { AuditPanel } from "@/components/AuditPanel";
import { requireAdmin } from "@/lib/admin-gate";

export const metadata: Metadata = {
  title: "Audit",
};

export default async function AuditPage() {
  await requireAdmin();

  return (
    <AdminShell current="audit">
      <h1 className="text-[28px] font-semibold leading-tight text-[#163A59] sm:text-[32px]">
        Audit
      </h1>
      <p className="mt-4 max-w-3xl text-base leading-7 text-[#24313A]">
        Publish, pause, delete, access grants, imports, link decisions, teaching
        decisions, and learner exports. This list is read-only. It does not
        change attempts, Review cycles, Interview records, or answer keys.
      </p>
      <div className="mt-6">
        <AuditPanel />
      </div>
    </AdminShell>
  );
}
