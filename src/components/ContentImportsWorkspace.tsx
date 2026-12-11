"use client";

import { useEffect, useState } from "react";
import { useAdminSession } from "@/components/AdminSessionProvider";
import { ContentClearAllPanel } from "@/components/ContentClearAllPanel";
import { ContentImportForm } from "@/components/ContentImportForm";
import { EligibilitySummary } from "@/components/EligibilitySummary";
import { ImportTabs } from "@/components/ImportTabs";
import { ImportedQuestionsTable } from "@/components/ImportedQuestionsTable";
import { LinkApprovalTable } from "@/components/LinkApprovalTable";
import { TeachingApprovalTable } from "@/components/TeachingApprovalTable";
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

  return (
    <ImportTabs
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
      links={<LinkApprovalTable />}
      teaching={<TeachingApprovalTable />}
    />
  );
}