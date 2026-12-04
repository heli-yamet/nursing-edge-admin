"use client";

import { useEffect, useState } from "react";
import { useAdminSession } from "@/components/AdminSessionProvider";
import { adminFetch } from "@/lib/admin-session";

type LearnerRow = {
  learner_id: string | null;
  email: string;
  first_name: string;
  status: string;
  created_at: string;
};

function whenLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleString();
}

export function AccountsLearnersTable({ reloadKey }: { reloadKey: number }) {
  const session = useAdminSession();
  const [learners, setLearners] = useState<LearnerRow[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (session.phase !== "ready") {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const response = await adminFetch("/api/admin/learners");
        const data = (await response.json()) as {
          ok?: boolean;
          learners?: LearnerRow[];
          error?: string;
        };
        if (cancelled) {
          return;
        }
        if (!data.ok) {
          setError(data.error ?? "Could not load learners.");
          setLearners([]);
          return;
        }
        setError("");
        setLearners(data.learners ?? []);
      } catch {
        if (!cancelled) {
          setError("Could not reach the server. Try again.");
          setLearners([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session.phase, reloadKey]);

  if (learners === null) {
    return null;
  }

  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold text-[#163A59]">Learners</h2>
      {error ? (
        <p className="mt-4 text-base text-[#9B2C2C]" role="alert">
          {error}
        </p>
      ) : null}
      {learners.length === 0 && !error ? (
        <p className="mt-4 text-base text-[#66727A]">No learners yet.</p>
      ) : null}
      {learners.length > 0 ? (
        <div className="mt-4 overflow-auto rounded-[10px] border border-[#D9E1E5] bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#F7F9FA] text-[#163A59]">
              <tr>
                <th className="px-3 py-2 font-medium">Email</th>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {learners.map((learner) => (
                <tr
                  key={learner.learner_id ?? `pending-${learner.email}`}
                  className="border-t border-[#D9E1E5]"
                >
                  <td className="px-3 py-2 align-top">{learner.email}</td>
                  <td className="px-3 py-2 align-top">{learner.first_name}</td>
                  <td className="px-3 py-2 align-top">{learner.status}</td>
                  <td className="px-3 py-2 align-top">
                    {whenLabel(learner.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
