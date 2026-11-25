"use client";

import { useCallback, useEffect, useState } from "react";
import { adminFetch, readAdminToken } from "@/lib/admin-session";

type PendingAdmin = {
  admin_id: string;
  email: string;
  status: string;
  created_at: string;
};

function whenLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}

export function AdminAccountApprovals() {
  const [pending, setPending] = useState<PendingAdmin[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!readAdminToken()) {
      setMessage("Sign in again to load pending admin accounts.");
      return;
    }
    setMessage(null);
    try {
      const response = await adminFetch("/api/admin/admin-accounts");
      const payload = (await response.json()) as {
        ok?: boolean;
        reason?: string;
        error?: string;
        pending?: PendingAdmin[];
      };
      if (!payload.ok) {
        setPending(null);
        setMessage(
          payload.reason ??
            payload.error ??
            "Could not load pending admin accounts.",
        );
        return;
      }
      setPending(payload.pending ?? []);
    } catch {
      setPending(null);
      setMessage("Could not load pending admin accounts.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function decide(adminId: string, decision: "approve" | "reject") {
    if (!readAdminToken()) {
      setMessage("Sign in again.");
      return;
    }
    setBusyId(adminId);
    setMessage(null);
    try {
      const response = await adminFetch("/api/admin/admin-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ admin_id: adminId, decision }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        reason?: string;
        email?: string;
        status?: string;
      };
      if (!payload.ok) {
        setMessage(payload.reason ?? "That change did not save.");
        return;
      }
      setMessage(
        payload.status === "ACTIVE"
          ? `${payload.email ?? "Account"} can sign in.`
          : `${payload.email ?? "Account"} was rejected.`,
      );
      await load();
    } catch {
      setMessage("Could not save that decision.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section
      className="mt-10 rounded-[16px] border border-[#D9E1E5] bg-white p-5"
      aria-labelledby="admin-approvals-heading"
    >
      <h2
        id="admin-approvals-heading"
        className="text-xl font-semibold text-[#163A59]"
      >
        Admin account approvals
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#5C6B74]">
        New admin registrations stay pending until you approve them here.
        Rejected accounts cannot sign in.
      </p>
      {message ? (
        <p className="mt-3 text-base text-[#24313A]" role="status">
          {message}
        </p>
      ) : null}
      {pending === null ? null : pending.length === 0 ? (
        <p className="mt-4 text-base text-[#66727A]">No pending admin accounts.</p>
      ) : (
        <div className="mt-4 overflow-auto rounded-[10px] border border-[#D9E1E5]">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#F7F9FA] text-[#163A59]">
              <tr>
                <th className="px-3 py-2 font-medium">Email</th>
                <th className="px-3 py-2 font-medium">Registered</th>
                <th className="px-3 py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((row) => (
                <tr key={row.admin_id} className="border-t border-[#D9E1E5]">
                  <td className="px-3 py-2 align-top">{row.email}</td>
                  <td className="px-3 py-2 align-top">
                    {whenLabel(row.created_at)}
                  </td>
                  <td className="px-3 py-2 align-top">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === row.admin_id}
                        onClick={() => void decide(row.admin_id, "approve")}
                        className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#0B7F86] px-4 text-sm font-medium text-white hover:bg-[#08666C] disabled:opacity-60"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === row.admin_id}
                        onClick={() => void decide(row.admin_id, "reject")}
                        className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#D9E1E5] bg-white px-4 text-sm font-medium text-[#9B2C2C] hover:bg-[#FEF3F3] disabled:opacity-60"
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}