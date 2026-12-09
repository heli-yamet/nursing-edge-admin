"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminSession } from "@/components/AdminSessionProvider";
import { adminFetch } from "@/lib/admin-session";

type Preview =
  | {
      ok: true;
      decision: "approve" | "reject";
      entitlement_id: string;
      email: string;
      request_name: string;
      request_context: string | null;
      pending: boolean;
    }
  | { ok: false; reason: string; alreadyHandled?: boolean };

export function RequestProcessPanel() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const session = useAdminSession();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!token || session.phase !== "ready") {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const response = await adminFetch(
          `/api/admin/access-requests/token?token=${encodeURIComponent(token)}`,
        );
        const data = (await response.json()) as {
          ok?: boolean;
          preview?: Preview;
        };
        if (cancelled) {
          return;
        }
        if (data.preview) {
          setPreview(data.preview);
        } else {
          setPreview({ ok: false, reason: "Could not load this request." });
        }
      } catch {
        if (!cancelled) {
          setPreview({ ok: false, reason: "Could not reach the server." });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, session.phase]);

  async function runDecision() {
    if (!token) {
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const response = await adminFetch("/api/admin/access-requests/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        result?: { ok: boolean; reason?: string; alreadyHandled?: boolean };
      };
      if (data.result?.ok) {
        setDone(true);
        setMessage(
          data.result.alreadyHandled
            ? "This request was already handled."
            : "Done.",
        );
        return;
      }
      setMessage(data.result?.reason ?? "Action failed.");
    } catch {
      setMessage("Could not reach the server.");
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <p className="mt-6 text-base text-[#9B2C2C]" role="alert">
        Missing request token.
      </p>
    );
  }

  if (session.phase !== "ready") {
    return <p className="mt-6 text-base text-[#66727A]">Checking sign-in…</p>;
  }

  if (preview === null) {
    return <p className="mt-6 text-base text-[#66727A]">Loading request…</p>;
  }

  if (!preview.ok) {
    return (
      <p className="mt-6 text-base text-[#24313A]" role="status">
        {preview.reason}
        {preview.alreadyHandled ? (
          <>
            {" "}
            <Link href="/accounts" className="text-[#0B7F86] underline">
              Accounts
            </Link>
          </>
        ) : null}
      </p>
    );
  }

  return (
    <div className="mt-8 rounded-[10px] border border-[#D9E1E5] bg-white p-6">
      <p className="text-sm font-medium uppercase tracking-wide text-[#0B7F86]">
        {preview.decision === "approve" ? "Approve access" : "Reject access"}
      </p>
      <p className="mt-3 text-base text-[#24313A]">
        <span className="font-medium">{preview.request_name}</span>
        <br />
        {preview.email}
      </p>
      {preview.request_context ? (
        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#66727A]">
          {preview.request_context}
        </p>
      ) : null}
      {done ? (
        <p className="mt-6 text-base text-[#24313A]" role="status">
          {message}{" "}
          <Link href="/accounts" className="font-medium text-[#0B7F86] underline">
            Back to Accounts
          </Link>
        </p>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => void runDecision()}
          className="mt-6 inline-flex min-h-[48px] items-center rounded-[10px] bg-[#0B7F86] px-5 text-base font-medium text-white hover:bg-[#08666C] disabled:opacity-60"
        >
          {busy
            ? "Working…"
            : preview.decision === "approve"
              ? "Confirm approval"
              : "Confirm rejection"}
        </button>
      )}
      {message && !done ? (
        <p className="mt-4 text-base text-[#9B2C2C]" role="alert">
          {message}
        </p>
      ) : null}
    </div>
  );
}