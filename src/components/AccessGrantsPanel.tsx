"use client";

import { useEffect, useState } from "react";
import { useAdminSession } from "@/components/AdminSessionProvider";
import { adminFetch } from "@/lib/admin-session";

type GrantAttempt = {
  audit_id: string;
  email: string;
  occurred_at?: string;
  outcome: "GRANTED" | "REJECTED";
  reason: string | null;
};

function outcomeLabel(outcome: GrantAttempt["outcome"]): string {
  return outcome === "GRANTED" ? "Granted" : "Rejected";
}

function whenLabel(value: string | undefined): string {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleString();
}

export function AccessGrantsPanel() {
  const session = useAdminSession();
  const [grants, setGrants] = useState<GrantAttempt[] | null>(null);

  useEffect(() => {
    if (session.phase !== "ready") {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const response = await adminFetch("/api/admin/access-grants");
        const data = (await response.json()) as {
          ok?: boolean;
          grants?: GrantAttempt[];
        };
        if (!cancelled) {
          setGrants(data.ok ? (data.grants ?? []) : []);
        }
      } catch {
        if (!cancelled) {
          setGrants([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session.phase]);

  if (grants === null) {
    return null;
  }
  if (grants.length === 0) {
    return null;
  }

  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold text-[#163A59]">Recent grants</h2>
      <div className="mt-4 overflow-auto rounded-[10px] border border-[#D9E1E5] bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-[#F7F9FA] text-[#163A59]">
            <tr>
              <th className="px-3 py-2 font-medium">Email</th>
              <th className="px-3 py-2 font-medium">When</th>
              <th className="px-3 py-2 font-medium">Outcome</th>
            </tr>
          </thead>
          <tbody>
            {grants.map((grant) => (
              <tr key={grant.audit_id} className="border-t border-[#D9E1E5]">
                <td className="px-3 py-2 align-top">{grant.email}</td>
                <td className="px-3 py-2 align-top">{whenLabel(grant.occurred_at)}</td>
                <td className="px-3 py-2 align-top">
                  {outcomeLabel(grant.outcome)}
                  {grant.reason ? (
                    <span className="mt-1 block text-[#66727A]">{grant.reason}</span>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}