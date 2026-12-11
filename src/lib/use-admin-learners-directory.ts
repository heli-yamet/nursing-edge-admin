"use client";

import { useCallback, useEffect, useState } from "react";
import { useAdminSession } from "@/components/AdminSessionProvider";
import { adminFetch } from "@/lib/admin-session";
import type { AdminLearnerDirectoryRow } from "@/lib/admin-learner-directory";

export function useAdminLearnersDirectory() {
  const session = useAdminSession();
  const [learners, setLearners] = useState<AdminLearnerDirectoryRow[] | null>(
    null,
  );
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const reload = useCallback(() => {
    setRefreshKey((value) => value + 1);
  }, []);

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
          learners?: AdminLearnerDirectoryRow[];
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
  }, [session.phase, refreshKey]);

  return { learners, error, reload, refreshKey };
}