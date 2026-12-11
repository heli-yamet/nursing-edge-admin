"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ACCOUNTS_LEARNERS_TABLE_PAGE,
  type AdminLearnerDirectoryRow,
} from "@/lib/admin-learner-directory";
import { useSelectedLearner } from "@/components/LearnersDirectoryProvider";
import { adminFetch } from "@/lib/admin-session";

function whenLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleString();
}

function AccountsLearnersTableBody({
  learners,
  onOpenProfile,
  onReload,
}: {
  learners: AdminLearnerDirectoryRow[];
  onOpenProfile: (row: AdminLearnerDirectoryRow) => void;
  onReload: () => void;
}) {
  const [dialogRow, setDialogRow] = useState<AdminLearnerDirectoryRow | null>(null);
  const [actionMessage, setActionMessage] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(ACCOUNTS_LEARNERS_TABLE_PAGE);
  const scrollRootRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    const root = scrollRootRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel) {
      return;
    }
    if (visibleCount >= learners.length) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((value) =>
            Math.min(value + ACCOUNTS_LEARNERS_TABLE_PAGE, learners.length),
          );
        }
      },
      { root, rootMargin: "120px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [learners.length, visibleCount]);

  async function decide(
    row: AdminLearnerDirectoryRow,
    decision: "approve" | "reject",
    event?: React.MouseEvent,
  ) {
    event?.stopPropagation();
    if (!row.entitlement_id) {
      return;
    }
    setBusyId(row.entitlement_id);
    setActionMessage("");
    try {
      const response = await adminFetch("/api/admin/access-requests/decide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entitlement_id: row.entitlement_id,
          decision,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        result?: { ok: boolean; reason?: string };
      };
      if (data.result?.ok) {
        setDialogRow(null);
        onReload();
        return;
      }
      setActionMessage(data.result?.reason ?? "Action failed.");
    } catch {
      setActionMessage("Could not reach the server.");
    } finally {
      setBusyId(null);
    }
  }

  const onRowClick = (row: AdminLearnerDirectoryRow) => {
    if (row.profile_available) {
      onOpenProfile(row);
      return;
    }
    if (row.status === "Pending") {
      setDialogRow(row);
      setActionMessage("");
    }
  };

  const visible = learners.slice(0, visibleCount);
  const pending = (row: AdminLearnerDirectoryRow) => row.status === "Pending";

  return (
    <>
      {actionMessage ? (
        <p className="mt-4 text-base text-[#9B2C2C]" role="alert">
          {actionMessage}
        </p>
      ) : null}
      <div
        ref={scrollRootRef}
        className="mt-4 max-h-[min(70vh,640px)] overflow-auto rounded-[10px] border border-[#D9E1E5] bg-white"
      >
        <table className="min-w-full text-left text-sm">
          <thead className="sticky top-0 z-[1] bg-[#F7F9FA] text-[#163A59]">
            <tr>
              <th className="px-3 py-2 font-medium">Email</th>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Created</th>
              <th className="px-3 py-2 font-medium w-28">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((learner) => {
              const clickable = learner.profile_available || pending(learner);
              return (
                <tr
                  key={
                    learner.learner_id ??
                    `pending-${learner.entitlement_id ?? learner.email}`
                  }
                  className={`border-t border-[#D9E1E5] ${
                    clickable ? "cursor-pointer hover:bg-[#F7F9FA]" : ""
                  }`}
                  onClick={() => onRowClick(learner)}
                >
                  <td className="px-3 py-2 align-top">{learner.email}</td>
                  <td className="px-3 py-2 align-top">{learner.first_name}</td>
                  <td className="px-3 py-2 align-top">{learner.status}</td>
                  <td className="px-3 py-2 align-top">
                    {whenLabel(learner.created_at)}
                  </td>
                  <td className="px-3 py-2 align-top">
                    {learner.profile_available ? (
                      <button
                        type="button"
                        title="View learner"
                        onClick={(event) => {
                          event.stopPropagation();
                          onOpenProfile(learner);
                        }}
                        className="inline-flex min-h-9 items-center rounded-[8px] border border-[#D9E1E5] px-2 text-sm font-medium text-[#0B7F86] hover:bg-[#E8F6F7]"
                      >
                        View
                      </button>
                    ) : pending(learner) ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          title="Approve"
                          disabled={busyId === learner.entitlement_id}
                          onClick={(event) =>
                            void decide(learner, "approve", event)
                          }
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#D9E1E5] text-[#0B7F86] hover:bg-[#E8F6F7] disabled:opacity-50"
                        >
                          ✓
                        </button>
                        <button
                          type="button"
                          title="Reject"
                          disabled={busyId === learner.entitlement_id}
                          onClick={(event) =>
                            void decide(learner, "reject", event)
                          }
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#D9E1E5] text-[#9B2C2C] hover:bg-[#FDF2F2] disabled:opacity-50"
                        >
                          ✕
                        </button>
                      </div>
                    ) : null}
                  </td>
                </tr>
              );
            })}
            {visibleCount < learners.length ? (
              <tr ref={sentinelRef}>
                <td
                  colSpan={5}
                  className="border-t border-[#D9E1E5] px-3 py-3 text-center text-sm text-[#66727A]"
                >
                  Loading more…
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {dialogRow ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pending-request-title"
          onClick={() => setDialogRow(null)}
        >
          <div
            className="w-full max-w-md rounded-[10px] bg-white p-6 shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <h3
              id="pending-request-title"
              className="text-lg font-semibold text-[#163A59]"
            >
              Access request
            </h3>
            <p className="mt-3 text-base text-[#24313A]">
              <span className="font-medium">{dialogRow.first_name}</span>
              <br />
              {dialogRow.email}
            </p>
            {dialogRow.request_context ? (
              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#66727A]">
                {dialogRow.request_context}
              </p>
            ) : (
              <p className="mt-3 text-sm text-[#66727A]">No context provided.</p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busyId === dialogRow.entitlement_id}
                onClick={() => void decide(dialogRow, "approve")}
                className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[#0B7F86] px-4 text-base font-medium text-white hover:bg-[#08666C] disabled:opacity-60"
              >
                Approve
              </button>
              <button
                type="button"
                disabled={busyId === dialogRow.entitlement_id}
                onClick={() => void decide(dialogRow, "reject")}
                className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[#D9E1E5] px-4 text-base font-medium text-[#9B2C2C] hover:bg-[#FDF2F2] disabled:opacity-60"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => setDialogRow(null)}
                className="inline-flex min-h-[44px] items-center rounded-[10px] px-4 text-base text-[#66727A] hover:bg-[#F7F9FA]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function AccountsLearnersTable({
  learners,
  error,
  refreshKey,
  onReload,
}: {
  learners: AdminLearnerDirectoryRow[] | null;
  error: string;
  refreshKey: number;
  onReload: () => void;
}) {
  const router = useRouter();
  const { selectLearner } = useSelectedLearner();

  const openProfile = useCallback(
    (row: AdminLearnerDirectoryRow) => {
      if (!row.profile_available) {
        return;
      }
      selectLearner(row.email);
      router.push("/learners");
    },
    [router, selectLearner],
  );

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
        <AccountsLearnersTableBody
          key={refreshKey}
          learners={learners}
          onOpenProfile={openProfile}
          onReload={onReload}
        />
      ) : null}
    </section>
  );
}