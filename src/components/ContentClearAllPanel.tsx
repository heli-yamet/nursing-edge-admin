"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useRef, useState } from "react";
import { adminFetch } from "@/lib/admin-session";
import { useDialogFocus } from "@/lib/dialog-focus";

const CONFIRM_PHRASE = "CLEAR";

type ClearResult = {
  ok?: boolean;
  reason?: string;
  error?: string;
  active_sessions_ended?: number;
  collections?: { collection: string; deleted: number }[];
};

export function ContentClearAllPanel() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmInput, setConfirmInput] = useState("");
  const [removeCalibration, setRemoveCalibration] = useState(true);
  const [removeExposures, setRemoveExposures] = useState(false);
  const [removeImportAudits, setRemoveImportAudits] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function openModal() {
    setConfirmInput("");
    setRemoveCalibration(true);
    setRemoveExposures(false);
    setRemoveImportAudits(true);
    setError(null);
    setSuccess(null);
    setOpen(true);
  }

  function closeModal() {
    if (busy) {
      return;
    }
    setOpen(false);
  }

  async function runClear() {
    if (confirmInput.trim() !== CONFIRM_PHRASE) {
      return;
    }
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await adminFetch("/api/admin/content-clear-all", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          confirm: confirmInput.trim(),
          remove_calibration: removeCalibration,
          remove_exposures: removeExposures,
          remove_import_audits: removeImportAudits,
        }),
      });
      const body = (await response.json()) as ClearResult;
      if (!response.ok || !body.ok) {
        setError(body.reason ?? body.error ?? "Clear all failed.");
        return;
      }
      const ended =
        typeof body.active_sessions_ended === "number"
          ? body.active_sessions_ended
          : 0;
      const totalDeleted =
        body.collections?.reduce((sum, row) => sum + row.deleted, 0) ?? 0;
      setSuccess(
        `Cleared ${totalDeleted} stored records. Ended ${ended} active learner session${
          ended === 1 ? "" : "s"
        }.`,
      );
      setOpen(false);
      router.refresh();
    } catch {
      setError("Clear all failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
  <section className="mt-8 rounded-[16px] border border-[#F9D4D4] bg-[#FFF5F5] p-5">
      <h2 className="text-base font-semibold text-[#9B2C2C]">Clear question bank</h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-[#4A5F73]">
        Removes all questions, versions, import batches, relationship data, and
        review schedules. Learner accounts and submitted attempt history stay in
        place unless you choose optional removals below.
      </p>
      {success ? (
        <p className="mt-3 text-sm font-medium text-[#1E7A4C]" role="status">
          {success}
        </p>
      ) : null}
      {error && !open ? (
        <p className="mt-3 text-sm font-medium text-[#9B2C2C]" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        className="mt-4 inline-flex min-h-[48px] items-center rounded-[10px] border border-[#E8B4B4] bg-white px-5 text-base font-semibold text-[#B42318] hover:bg-[#FDECEC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B42318]"
        onClick={openModal}
      >
        Clear all
      </button>

      {open ? (
        <ClearAllModal
          confirmInput={confirmInput}
          onConfirmInput={setConfirmInput}
          removeCalibration={removeCalibration}
          onRemoveCalibration={setRemoveCalibration}
          removeExposures={removeExposures}
          onRemoveExposures={setRemoveExposures}
          removeImportAudits={removeImportAudits}
          onRemoveImportAudits={setRemoveImportAudits}
          busy={busy}
          error={error}
          onNo={closeModal}
          onYes={() => void runClear()}
        />
      ) : null}
    </section>
  );
}

function ClearAllModal({
  confirmInput,
  onConfirmInput,
  removeCalibration,
  onRemoveCalibration,
  removeExposures,
  onRemoveExposures,
  removeImportAudits,
  onRemoveImportAudits,
  busy,
  error,
  onNo,
  onYes,
}: {
  confirmInput: string;
  onConfirmInput: (value: string) => void;
  removeCalibration: boolean;
  onRemoveCalibration: (value: boolean) => void;
  removeExposures: boolean;
  onRemoveExposures: (value: boolean) => void;
  removeImportAudits: boolean;
  onRemoveImportAudits: (value: boolean) => void;
  busy: boolean;
  error: string | null;
  onNo: () => void;
  onYes: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useDialogFocus({
    active: true,
    panelRef,
    onClose: () => {
      if (!busy) {
        onNo();
      }
    },
  });
  const canConfirm = confirmInput.trim() === CONFIRM_PHRASE && !busy;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#163A59]/40 px-4"
      onClick={busy ? undefined : onNo}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="clear-all-modal-title"
        className="w-full max-w-lg rounded-xl border border-[#D9E1E5] bg-white p-6 shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <h2
          id="clear-all-modal-title"
          className="text-lg font-semibold text-[#163A59]"
        >
          Clear entire question bank?
        </h2>
        <p className="mt-3 text-sm leading-6 text-[#24313A]">
          This cannot be undone. All staged and published questions, mapping
          data, support links, and saved review schedules will be removed from
          the database.
        </p>
        <p className="mt-3 rounded-[10px] border border-[#F9D4D4] bg-[#FFF5F5] px-3 py-2 text-sm leading-6 text-[#7A2E2E]">
          Every active learner session (Practice, Review, or Calibration) will
          be ended automatically before the clear runs, so learners are not left
          on missing question content.
        </p>

        <fieldset className="mt-4 space-y-2 text-sm text-[#24313A]">
          <legend className="sr-only">Optional removals</legend>
          <CheckboxRow
            checked={removeCalibration}
            onChange={onRemoveCalibration}
            label="Remove calibration blueprints and upload records"
            disabled={busy}
          />
          <CheckboxRow
            checked={removeExposures}
            onChange={onRemoveExposures}
            label="Remove learner exposure records"
            disabled={busy}
          />
          <CheckboxRow
            checked={removeImportAudits}
            onChange={onRemoveImportAudits}
            label="Remove import audits (publish, pause, delete)"
            disabled={busy}
          />
        </fieldset>

        <label className="mt-4 block text-sm font-medium text-[#163A59]">
          Type {CONFIRM_PHRASE} to proceed
          <input
            className="mt-2 w-full rounded-[10px] border border-[#D9E1E5] px-3 py-2 text-base"
            value={confirmInput}
            onChange={(event) => onConfirmInput(event.target.value)}
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
          />
        </label>

        {error ? (
          <p className="mt-3 text-sm font-medium text-[#9B2C2C]" role="alert">
            {error}
          </p>
        ) : null}

        <h3 className="mt-5 text-sm font-semibold text-[#163A59]">
          Do you want to continue?
        </h3>
        <ModalActions>
          <button
            type="button"
            className="min-h-[48px] rounded-[10px] px-5 text-base font-medium text-[#4A5F73]"
            onClick={onNo}
            disabled={busy}
          >
            No
          </button>
          <button
            type="button"
            className="min-h-[48px] rounded-[10px] bg-[#B42318] px-5 text-base font-semibold text-white disabled:opacity-50"
            onClick={onYes}
            disabled={!canConfirm}
            aria-busy={busy}
          >
            {busy ? "Clearing…" : "Yes, clear all"}
          </button>
        </ModalActions>
      </div>
    </div>
  );
}

function CheckboxRow({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <label className="flex min-h-[44px] cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        className="mt-1 h-5 w-5 accent-[#0B7F86]"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        disabled={disabled}
      />
      <span>{label}</span>
    </label>
  );
}

function ModalActions({ children }: { children: ReactNode }) {
  return (
    <div className="mt-3 flex flex-wrap justify-end gap-2">{children}</div>
  );
}