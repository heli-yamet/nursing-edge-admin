"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAdminSession } from "@/components/AdminSessionProvider";
import { adminFetch } from "@/lib/admin-session";
import type { AdminLearnerDirectoryRow } from "@/lib/admin-learner-directory";

type LearnersDirectoryContextValue = {
  learners: AdminLearnerDirectoryRow[] | null;
  error: string;
  directoryVersion: number;
  selectedEmail: string | null;
  selectLearner: (email: string | null) => void;
  reload: () => void;
};

const LearnersDirectoryContext = createContext<LearnersDirectoryContextValue | null>(
  null,
);

export function LearnersDirectoryProvider({ children }: { children: ReactNode }) {
  const session = useAdminSession();
  const [learners, setLearners] = useState<AdminLearnerDirectoryRow[] | null>(null);
  const [error, setError] = useState("");
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);
  const [loadGeneration, setLoadGeneration] = useState(0);

  const reload = useCallback(() => {
    setLoadGeneration((value) => value + 1);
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
  }, [session.phase, loadGeneration]);

  const value = useMemo(
    () => ({
      learners,
      error,
      directoryVersion: loadGeneration,
      selectedEmail,
      selectLearner: setSelectedEmail,
      reload,
    }),
    [learners, error, loadGeneration, selectedEmail, reload],
  );

  return (
    <LearnersDirectoryContext.Provider value={value}>
      {children}
    </LearnersDirectoryContext.Provider>
  );
}

export function useLearnersDirectory(): LearnersDirectoryContextValue {
  const context = useContext(LearnersDirectoryContext);
  if (!context) {
    throw new Error("useLearnersDirectory must be used within LearnersDirectoryProvider");
  }
  return context;
}