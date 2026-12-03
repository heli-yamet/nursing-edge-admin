"use client";

import { useEffect, useState } from "react";
import { OverviewCards } from "@/components/OverviewCards";
import { useAdminSession } from "@/components/AdminSessionProvider";
import { adminFetch } from "@/lib/admin-session";
import type { AdminOverviewPayload } from "@/lib/admin-overview-types";

export function OverviewPanel() {
  const session = useAdminSession();
  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (session.phase !== "ready") {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const response = await adminFetch("/api/admin/overview");
        const data = (await response.json()) as {
          ok?: boolean;
          overview?: AdminOverviewPayload;
        };
        if (cancelled) {
          return;
        }
        if (data.ok && data.overview) {
          setOverview(data.overview);
          setError(false);
        } else {
          setError(true);
        }
      } catch {
        if (!cancelled) {
          setError(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session.phase]);

  const admin = session.admin;

  return (
    <>
      <p className="text-sm font-medium tracking-wide text-[#0B7F86]">
        {admin?.role === "SUPER_ADMIN" ? "Super Admin" : "Admin"}
      </p>
      <h1 className="mt-2 text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Dashboard
      </h1>
      <p className="mt-4 text-base leading-7 text-[#24313A]">
        {admin ? `Signed in as ${admin.email}.` : null}
      </p>

      {overview ? (
        <div className="mt-8">
          <OverviewCards overview={overview} />
        </div>
      ) : error ? (
        <p className="mt-6 text-base text-[#B42318]">
          Overview counts could not be loaded.
        </p>
      ) : (
        <p className="mt-8 text-base text-[#66727A]">Loading overview…</p>
      )}
    </>
  );
}