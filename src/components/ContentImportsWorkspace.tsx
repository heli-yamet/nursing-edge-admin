"use client";

import { useCallback, useEffect, useState } from "react";
import { useAdminSession } from "@/components/AdminSessionProvider";
import { ContentClearAllPanel } from "@/components/ContentClearAllPanel";
import { ContentImportForm } from "@/components/ContentImportForm";
import { EligibilitySummary } from "@/components/EligibilitySummary";
import { ImportTabs } from "@/components/ImportTabs";
import { ImportedQuestionsTable } from "@/components/ImportedQuestionsTable";
import {
  LinkApprovalTable,
  type AdminLinkRow,
} from "@/components/LinkApprovalTable";
import {
  TeachingApprovalTable,
  type AdminTeachingRow,
} from "@/components/TeachingApprovalTable";
import { PriorBatches } from "@/components/PriorBatches";
import { adminFetch } from "@/lib/admin-session";

type ImportBatch = {
  batch_id: string;
  created_at?: string;
  source: string;
  line_count: number;
  passed_count: number;
  failed_count: number;
  unchanged_count: number;
};

type ImportedQuestion = {
  question_id: string;
  question_version_id: string;
  workbook_row: string;
  format: string;
  publication_status: "STAGED" | "PUBLISHED";
  active?: boolean;
  on_calibration_blueprint?: boolean;
  calibration_question?: boolean;
  role?: string | null;
};

type EligibilityReport = {
  imported: number;
  published: number;
  mvp_eligible: number;
  calibration_reserved?: number;
  unavailable_invalid: number;
  unsupported_interaction: number;
  launch_eligible_minimum: number;
  launch_gate_met: boolean;
};

export function ContentImportsWorkspace() {
  const session = useAdminSession();
  const [questionsReady, setQuestionsReady] = useState(false);
  const [batches, setBatches] = useState<ImportBatch[]>([]);
  const [questions, setQuestions] = useState<ImportedQuestion[]>([]);
  const [eligibility, setEligibility] = useState<EligibilityReport | null>(null);
  const [linksState, setLinksState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [links, setLinks] = useState<AdminLinkRow[]>([]);
  const [teachingState, setTeachingState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [teachings, setTeachings] = useState<AdminTeachingRow[]>([]);

  useEffect(() => {
    if (session.phase !== "ready") {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const response = await adminFetch("/api/admin/content-imports");
        const list = (await response.json()) as {
          ok?: boolean;
          batches?: ImportBatch[];
          questions?: ImportedQuestion[];
          eligibility?: EligibilityReport;
        };
        if (cancelled) {
          return;
        }
        if (list.ok) {
          setBatches(list.batches ?? []);
          setQuestions(list.questions ?? []);
          setEligibility(list.eligibility ?? null);
        }
        setQuestionsReady(true);
      } catch {
        if (!cancelled) {
          setQuestionsReady(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session.phase]);

  const loadLinks = useCallback(async () => {
    if (linksState === "loading" || linksState === "ready") {
      return;
    }
    setLinksState("loading");
    try {
      const response = await adminFetch("/api/admin/link-decisions");
      const data = (await response.json()) as {
        ok?: boolean;
        links?: AdminLinkRow[];
      };
      if (data.ok) {
        setLinks(data.links ?? []);
        setLinksState("ready");
      } else {
        setLinksState("error");
      }
    } catch {
      setLinksState("error");
    }
  }, [linksState]);

  const loadTeaching = useCallback(async () => {
    if (teachingState === "loading" || teachingState === "ready") {
      return;
    }
    setTeachingState("loading");
    try {
      const response = await adminFetch("/api/admin/teaching-decisions");
      const data = (await response.json()) as {
        ok?: boolean;
        teachings?: AdminTeachingRow[];
      };
      if (data.ok) {
        setTeachings(data.teachings ?? []);
        setTeachingState("ready");
      } else {
        setTeachingState("error");
      }
    } catch {
      setTeachingState("error");
    }
  }, [teachingState]);

  const onTabChange = useCallback(
    (tab: "questions" | "links" | "teaching") => {
      if (tab === "links") {
        void loadLinks();
      }
      if (tab === "teaching") {
        void loadTeaching();
      }
    },
    [loadLinks, loadTeaching],
  );

  return (
    <ImportTabs
      onTabChange={onTabChange}
      questions={
        <>
          <h1 className="pt-6 text-xl font-semibold text-[#163A59]">
            Import questions
          </h1>
          <p className="mt-2 text-base leading-7 text-[#24313A]">
            Upload a C2 workbook. Each question is validated and staged. Select
            staged versions to publish or delete, published versions to pause, or
            exactly 35 versions as the Calibration set. Learners still do not see
            questions.
          </p>
          <ContentImportForm />
          <ContentClearAllPanel />
          {questionsReady ? (
            <>
              <EligibilitySummary report={eligibility} />
              <ImportedQuestionsTable questions={questions} />
              <PriorBatches batches={batches} />
            </>
          ) : (
            <p className="mt-6 text-base text-[#66727A]">Loading imports…</p>
          )}
        </>
      }
      links={
        linksState === "idle" || linksState === "loading" ? (
          <p className="pt-6 text-base text-[#66727A]">Loading links…</p>
        ) : (
          <LinkApprovalTable
            links={links}
            loadError={linksState === "error" ? "Links could not be loaded." : ""}
          />
        )
      }
      teaching={
        teachingState === "idle" || teachingState === "loading" ? (
          <p className="pt-6 text-base text-[#66727A]">Loading teaching…</p>
        ) : (
          <TeachingApprovalTable
            teachings={teachings}
            loadError={
              teachingState === "error" ? "Teaching rows could not be loaded." : ""
            }
          />
        )
      }
    />
  );
}