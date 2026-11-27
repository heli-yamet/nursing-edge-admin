"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { adminFetch } from "@/lib/admin-session";
import {
  DATABASE_JOB_ARMED_EVENT,
  armDatabaseJobTracking,
  disarmDatabaseJobTracking,
  isDatabaseJobTrackingArmed,
} from "@/lib/database-job-track";
import { useDialogFocus } from "@/lib/dialog-focus";

type Job = {
  job_id: string;
  kind: "backup" | "restore";
  status: "running" | "completed" | "failed";
  backup_name: string;
  percent: number;
  message: string;
  error: string | null;
};

const POLL_MS = 2000;

export function DatabaseJobOverlay() {
  const panelRef = useRef<HTMLDivElement>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [visible, setVisible] = useState(false);
  const advancing = useRef(false);
  const terminal = useRef(false);
  const jobRef = useRef<Job | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const publishJob = (next: Job | null) => {
    jobRef.current = next;
    setJob(next);
  };

  const stopPolling = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const poll = useCallback(async () => {
    if (terminal.current && jobRef.current) {
      publishJob(jobRef.current);
      setVisible(true);
      return;
    }

    const activeResponse = await adminFetch("/api/admin/database-backups/active");
    const activeData = (await activeResponse.json()) as {
      ok?: boolean;
      active_job?: Job | null;
    };
    const active = activeData.active_job ?? null;

    if (!active || active.status !== "running") {
      if (active && active.status !== "running") {
        publishJob(active);
        setVisible(true);
        terminal.current = true;
        disarmDatabaseJobTracking();
        stopPolling();
        return;
      }
      if (!terminal.current) {
        setVisible(false);
        publishJob(null);
        disarmDatabaseJobTracking();
        stopPolling();
      }
      return;
    }

    publishJob(active);
    setVisible(true);

    if (advancing.current) {
      return;
    }
    advancing.current = true;
    try {
      const advance = await adminFetch("/api/admin/database-backups/advance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ job_id: active.job_id }),
      });
      const advanceData = (await advance.json()) as { ok?: boolean; job?: Job | null };
      if (advanceData.job) {
        publishJob(advanceData.job);
        setVisible(true);
        if (advanceData.job.status !== "running") {
          terminal.current = true;
          disarmDatabaseJobTracking();
          stopPolling();
        }
      }
    } finally {
      advancing.current = false;
    }
  }, [stopPolling]);

  const startPolling = useCallback(() => {
    if (intervalRef.current !== null) {
      return;
    }
    void poll();
    intervalRef.current = window.setInterval(() => {
      void poll();
    }, POLL_MS);
  }, [poll]);

  useEffect(() => {
    const onArmed = () => startPolling();

    if (isDatabaseJobTrackingArmed()) {
      startPolling();
    } else {
      void (async () => {
        const activeResponse = await adminFetch("/api/admin/database-backups/active");
        const activeData = (await activeResponse.json()) as {
          ok?: boolean;
          active_job?: Job | null;
        };
        if (activeData.active_job?.status === "running") {
          armDatabaseJobTracking();
        }
      })();
    }

    window.addEventListener(DATABASE_JOB_ARMED_EVENT, onArmed);
    return () => {
      window.removeEventListener(DATABASE_JOB_ARMED_EVENT, onArmed);
      stopPolling();
    };
  }, [startPolling, stopPolling]);

  const close = () => {
    terminal.current = false;
    setVisible(false);
    publishJob(null);
    disarmDatabaseJobTracking();
  };

  const jobStillRunning = visible && job?.status === "running";

  useDialogFocus({
    active: visible && job !== null,
    panelRef,
    onClose: jobStillRunning ? () => undefined : close,
  });

  if (!visible || !job) {
    return null;
  }

  const running = job.status === "running";
  const title = job.kind === "backup" ? "Database backup" : "Database restore";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#163A59]/40 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="database-job-title"
    >
      <div
        ref={panelRef}
        className="w-full max-w-md rounded-xl border border-[#D9E1E5] bg-white p-6 shadow-lg"
      >
        <h2 id="database-job-title" className="text-lg font-semibold text-[#163A59]">
          {title}
        </h2>
        <p className="mt-2 text-sm text-[#4A5F73]">{job.backup_name}</p>
        <p className="mt-3 text-sm text-[#163A59]">{job.message}</p>
        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#E8EEF1]">
          <div
            className="h-full rounded-full bg-[#0B7F86] transition-all"
            style={{ width: `${Math.max(0, Math.min(100, job.percent))}%` }}
          />
        </div>
        <p className="mt-2 text-sm font-medium text-[#08666C]">{job.percent}%</p>
        {job.error ? (
          <p className="mt-3 text-sm text-[#B42318]">{job.error}</p>
        ) : null}
        {!running ? (
          <button
            type="button"
            className="mt-5 min-h-[48px] w-full rounded-[10px] bg-[#0B7F86] text-base font-semibold text-white"
            onClick={close}
          >
            Close
          </button>
        ) : (
          <p className="mt-4 text-xs text-[#4A5F73]">
            Other backup and restore actions stay disabled until this job finishes.
          </p>
        )}
      </div>
    </div>
  );
}