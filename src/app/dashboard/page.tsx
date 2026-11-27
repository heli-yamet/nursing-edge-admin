import type { Metadata } from "next";
import { AdminShell } from "@/components/AdminShell";
import { OverviewCards } from "@/components/OverviewCards";
import { requireAdmin } from "@/lib/admin-gate";
import { adminApi } from "@/lib/site";

export const metadata: Metadata = {
  title: "Overview",
};

export default async function DashboardPage() {
  const { admin, token } = await requireAdmin();

  const overviewResponse = await fetch(adminApi("/api/admin/overview"), {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  const overviewData = (await overviewResponse.json()) as {
    ok?: boolean;
    overview?: Parameters<typeof OverviewCards>[0]["overview"];
  };

  return (
    <AdminShell current="dashboard">
      <p className="text-sm font-medium tracking-wide text-[#0B7F86]">
        {admin.role === "SUPER_ADMIN" ? "Super Admin" : "Admin"}
      </p>
      <h1 className="mt-2 text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Overview
      </h1>
      <p className="mt-4 text-base leading-7 text-[#24313A]">
        Signed in as {admin.email}.
      </p>

      {overviewData.ok && overviewData.overview ? (
        <div className="mt-8">
          <OverviewCards overview={overviewData.overview} />
        </div>
      ) : (
        <p className="mt-6 text-base text-[#B42318]">
          Overview counts could not be loaded.
        </p>
      )}
    </AdminShell>
  );
}
