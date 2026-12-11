"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSelectedLearner } from "@/components/LearnersDirectoryProvider";
import { useAdminLearnersDirectory } from "@/lib/use-admin-learners-directory";
import {
  LEARNER_COMBOBOX_OPTION_CAP,
  learnerDirectoryLabel,
  matchesDirectoryFilter,
} from "@/lib/admin-learner-directory";
import { useInfiniteAdminLoad } from "@/lib/use-infinite-admin-load";
import { adminFetch, readAdminToken } from "@/lib/admin-session";

function sessionTypeLabel(type: string): string {
  if (type === "REVIEW") {
    return "Review";
  }
  if (type === "CALIBRATION") {
    return "Calibration";
  }
  return "Train";
}

type TimelineInterview = {
  delivery_id: string;
  label: string;
  delivered_at: string;
};

type TimelineAttempt = {
  kind: "attempt";
  at: string;
  attempt_id: string;
  session_id: string;
  session_type: string;
  position: number;
  question_label: string;
  correct: boolean;
  confidence: string;
  six_state_label: string;
  review_effect: string | null;
  cycle_id: string | null;
  interviews: TimelineInterview[];
  question_id: string;
  question_version_id: string;
};

type TimelineSkip = {
  kind: "support_skip";
  at: string;
  session_id: string;
  position: number;
  question_label: string;
  summary: string;
  cycle_id: string | null;
};

type TimelineEntry = TimelineAttempt | TimelineSkip;

type LearnerProfile = {
  learner_id: string;
  email: string;
  first_name: string;
  created_at: string;
  access_summary: string;
  calibration_summary: string;
  activity: {
    train_sessions: number;
    review_sessions: number;
    calibration_sessions: number;
    committed_attempts: number;
    active_review_cycles: number;
    completed_review_cycles: number;
  };
};

type ReviewTrace = {
  cycle_id: string;
  question_id: string;
  stage: string;
  state: string;
  due_at: string;
  active_window_expires_at: string;
  paused_duration_ms: number;
  paused_at: string | null;
  rule_set_version: string;
  triggering_attempt_id: string;
  triggering_six_state: string;
  closure_reason: string | null;
  source_attempt: {
    attempt_id: string;
    committed_at: string;
    six_state: string;
    session_type: string;
  } | null;
  transitions: {
    transition_id: string;
    attempt_id: string;
    occurred_at: string;
    from_stage: string | null;
    to_stage: string | null;
    reason: string;
    effect: string | null;
  }[];
  sessions: {
    session_id: string;
    created_at: string;
    state: string;
    order_seed: string | null;
    assignments: {
      position: number;
      question_version_id: string;
      kind_label: string;
      cycle_id: string | null;
      matches_trace_cycle: boolean;
    }[];
    deferred_owners: {
      cycle_id: string;
      stage: string;
      due_at: string;
      reason_label: string;
      matches_trace_cycle?: boolean;
    }[];
  }[];
};

function whenLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}

function timelineEntryId(entry: TimelineEntry): string {
  if (entry.kind === "attempt") {
    return entry.attempt_id;
  }
  return `skip:${entry.session_id}:${entry.position}`;
}

async function fetchLearnerProfile(emailParam: string): Promise<{
  learner?: LearnerProfile;
  message?: string;
}> {
  if (!readAdminToken()) {
    return { message: "Sign in again before searching." };
  }
  const profileParams = new URLSearchParams({ email: emailParam });
  const profileResponse = await adminFetch(
    `/api/admin/learners/profile?${profileParams}`,
  );
  const profilePayload = (await profileResponse.json()) as {
    ok?: boolean;
    reason?: string;
    error?: string;
    learner?: LearnerProfile;
  };
  if (!profilePayload.ok || !profilePayload.learner) {
    return {
      message:
        profilePayload.reason ??
        profilePayload.error ??
        "Could not load that learner.",
    };
  }
  return { learner: profilePayload.learner };
}

function LearnerActivityTimeline({
  email,
  showIds,
  traceBusy,
  onOpenTrace,
}: {
  email: string;
  showIds: boolean;
  traceBusy: boolean;
  onOpenTrace: (cycleId: string) => void;
}) {
  const fetchPage = useCallback(
    async (cursor: string | null, signal: AbortSignal) => {
      const params = new URLSearchParams({ email, limit: "50" });
      if (cursor) {
        params.set("cursor", cursor);
      }
      const response = await adminFetch(
        `/api/admin/learners/timeline?${params}`,
        { signal },
      );
      const payload = (await response.json()) as {
        ok?: boolean;
        items?: TimelineEntry[];
        next_cursor?: string | null;
        reason?: string;
        error?: string;
      };
      if (!payload.ok || !payload.items) {
        throw new Error(
          payload.reason ?? payload.error ?? "Could not load learner activity.",
        );
      }
      return {
        items: payload.items,
        next_cursor: payload.next_cursor ?? null,
      };
    },
    [email],
  );

  const {
    items: timeline,
    status,
    loadingMore,
    hasMore,
    error,
    reload,
    sentinelRef,
  } = useInfiniteAdminLoad({
    enabled: email.trim() !== "",
    resetKey: email,
    getItemId: timelineEntryId,
    fetchPage,
  });

  if (status === "loading" && timeline.length === 0) {
    return (
      <p className="mt-2 text-base text-[#66727A]">Loading activity…</p>
    );
  }

  if (status === "error") {
    return (
      <p className="mt-2 text-base text-[#8B2E2E]" role="status">
        {error}{" "}
        <button
          type="button"
          className="font-medium underline"
          onClick={() => reload()}
        >
          Retry
        </button>
      </p>
    );
  }

  if (timeline.length === 0 && status === "ready") {
    return (
      <p className="mt-2 text-base text-[#66727A]">No committed activity yet.</p>
    );
  }

  return (
    <ol className="mt-4 flex flex-col gap-3">
      {timeline.map((entry) =>
        entry.kind === "support_skip" ? (
          <li
            key={timelineEntryId(entry)}
            className="rounded-[10px] border border-[#D9E1E5] bg-[#F7F9FA] p-4"
          >
            <p className="text-sm text-[#66727A]">{whenLabel(entry.at)}</p>
            <p className="mt-1 font-medium text-[#163A59]">
              Physiology support skipped
            </p>
            <p className="mt-1 text-base text-[#24313A]">{entry.summary}</p>
            <p className="mt-2 text-sm text-[#24313A]">{entry.question_label}</p>
          </li>
        ) : (
          <li
            key={timelineEntryId(entry)}
            className="rounded-[10px] border border-[#D9E1E5] bg-white p-4"
          >
            <p className="text-sm text-[#66727A]">{whenLabel(entry.at)}</p>
            <p className="mt-1 text-base text-[#24313A]">
              {sessionTypeLabel(entry.session_type)} ·{" "}
              {entry.correct ? "Correct" : "Incorrect"} · {entry.six_state_label}
            </p>
            <p className="mt-2 text-sm text-[#24313A]">{entry.question_label}</p>
            {entry.review_effect ? (
              <p className="mt-2 text-sm font-medium text-[#08666C]">
                {entry.review_effect}
              </p>
            ) : null}
            {entry.interviews.length > 0 ? (
              <ul className="mt-2 list-disc pl-5 text-sm text-[#24313A]">
                {entry.interviews.map((step) => (
                  <li key={step.delivery_id}>
                    {step.label} · {whenLabel(step.delivered_at)}
                  </li>
                ))}
              </ul>
            ) : null}
            {entry.cycle_id ? (
              <button
                type="button"
                disabled={traceBusy}
                onClick={() => onOpenTrace(entry.cycle_id!)}
                className="mt-3 text-sm font-semibold text-[#0B7F86] underline disabled:opacity-60"
              >
                Review Trace
              </button>
            ) : null}
            {showIds ? (
              <p className="mt-2 font-mono text-xs text-[#66727A]">
                attempt {entry.attempt_id} · version {entry.question_version_id}
              </p>
            ) : null}
          </li>
        ),
      )}
      {hasMore || loadingMore ? (
        <li className="rounded-[10px] border border-dashed border-[#D9E1E5] p-4 text-center text-sm text-[#66727A]">
          <div ref={sentinelRef}>
            {loadingMore ? "Loading more activity…" : "Scroll for older activity…"}
          </div>
        </li>
      ) : null}
    </ol>
  );
}

export function LearnersPanel() {
  const { selectedEmail, selectLearner } = useSelectedLearner();
  const { learners: directory } = useAdminLearnersDirectory();
  const [query, setQuery] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const deferredQuery = useDeferredValue(query);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [learnerCache, setLearnerCache] = useState<{
    email: string;
    data: LearnerProfile;
  } | null>(null);
  const [trace, setTrace] = useState<ReviewTrace | null>(null);
  const [traceBusy, setTraceBusy] = useState(false);
  const [showIds, setShowIds] = useState(false);
  const comboboxRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const profileRows = useMemo(
    () => directory?.filter((row) => row.profile_available) ?? [],
    [directory],
  );

  const filteredOptions = profileRows
    .filter((row) => matchesDirectoryFilter(row, deferredQuery))
    .slice(0, LEARNER_COMBOBOX_OPTION_CAP);

  const selectedRow = useMemo(
    () =>
      selectedEmail
        ? (profileRows.find((entry) => entry.email === selectedEmail) ?? null)
        : null,
    [selectedEmail, profileRows],
  );

  const comboboxDisplay =
    query || (selectedRow ? learnerDirectoryLabel(selectedRow) : "");

  const learner =
    selectedEmail && learnerCache?.email === selectedEmail
      ? learnerCache.data
      : null;

  const trimmedQuery = comboboxDisplay.trim().toLowerCase();
  const exactMatch = profileRows.some(
    (row) => row.email.toLowerCase() === trimmedQuery,
  );

  useEffect(() => {
    if (!selectedEmail || directory === null) {
      return;
    }
    const row = directory.find(
      (entry) => entry.email === selectedEmail && entry.profile_available,
    );
    if (row) {
      setQuery((current) => current || learnerDirectoryLabel(row));
    }
  }, [directory, selectedEmail]);

  useEffect(() => {
    if (!selectedEmail) {
      return;
    }
    let cancelled = false;
    void (async () => {
      await undefined;
      if (cancelled) {
        return;
      }
      setBusy(true);
      setMessage("");
      setTrace(null);
      try {
        const result = await fetchLearnerProfile(selectedEmail);
        if (cancelled) {
          return;
        }
        if (result.learner) {
          setLearnerCache({ email: selectedEmail, data: result.learner });
          return;
        }
        setLearnerCache(null);
        setMessage(result.message ?? "Could not load that learner.");
      } catch {
        if (!cancelled) {
          setLearnerCache(null);
          setMessage("Could not reach the server. Try again.");
        }
      } finally {
        if (!cancelled) {
          setBusy(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedEmail]);

  useEffect(() => {
    if (!listOpen) {
      return;
    }
    function onPointer(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }
      if (comboboxRef.current?.contains(target)) {
        return;
      }
      setListOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setListOpen(false);
      }
    }
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [listOpen]);

  function pickLearner(email: string, label: string) {
    setQuery(label);
    setListOpen(false);
    selectLearner(email);
  }

  function onQueryChange(value: string) {
    setQuery(value);
    if (
      selectedEmail &&
      value.trim().toLowerCase() !== selectedEmail.toLowerCase()
    ) {
      selectLearner(null);
    }
    setListOpen(true);
  }

  async function openTrace(cycleId: string) {
    if (!learner) {
      return;
    }
    setTraceBusy(true);
    setTrace(null);
    try {
      const params = new URLSearchParams({
        learner_id: learner.learner_id,
        cycle_id: cycleId,
      });
      const response = await adminFetch(`/api/admin/review-trace?${params}`);
      const payload = (await response.json()) as {
        ok?: boolean;
        reason?: string;
        trace?: ReviewTrace;
      };
      if (!payload.ok || !payload.trace) {
        setMessage(payload.reason ?? "Could not load Review Trace.");
        return;
      }
      setTrace(payload.trace);
    } catch {
      setMessage("Could not load Review Trace.");
    } finally {
      setTraceBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div ref={comboboxRef} className="relative max-w-xl">
        <label
          className="flex flex-col gap-1 text-sm font-medium text-[#163A59]"
          htmlFor="learner-combobox"
        >
          Find learner
          <input
            id="learner-combobox"
            type="search"
            role="combobox"
            aria-expanded={listOpen}
            aria-controls={listId}
            aria-autocomplete="list"
            value={comboboxDisplay}
            onChange={(event) => onQueryChange(event.target.value)}
            onFocus={() => setListOpen(true)}
            placeholder="Name or email"
            className="min-h-[48px] rounded-[10px] border border-[#D9E1E5] px-3 text-base font-normal text-[#24313A]"
            autoComplete="off"
          />
        </label>
        {listOpen && profileRows.length > 0 ? (
          <ul
            id={listId}
            role="listbox"
            className="absolute z-10 mt-1 max-h-72 w-full overflow-auto rounded-[10px] border border-[#D9E1E5] bg-white py-1 shadow-lg"
          >
            {filteredOptions.length === 0 ? (
              <li className="px-3 py-2 text-sm text-[#66727A]">No matches</li>
            ) : (
              filteredOptions.map((row) => (
                <li
                  key={row.learner_id ?? row.email}
                  role="option"
                  aria-selected={row.email === selectedEmail}
                >
                  <button
                    type="button"
                    className="flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-[#F7F9FA]"
                    onClick={() =>
                      pickLearner(row.email, learnerDirectoryLabel(row))
                    }
                  >
                    <span className="font-medium text-[#163A59]">
                      {row.first_name || row.email}
                    </span>
                    <span className="text-[#66727A]">{row.email}</span>
                  </button>
                </li>
              ))
            )}
            {profileRows.length > LEARNER_COMBOBOX_OPTION_CAP &&
            filteredOptions.length >= LEARNER_COMBOBOX_OPTION_CAP ? (
              <li className="border-t border-[#D9E1E5] px-3 py-2 text-xs text-[#66727A]">
                Type more to narrow the list.
              </li>
            ) : null}
          </ul>
        ) : null}
        {busy ? (
          <p className="mt-2 text-sm text-[#66727A]" role="status">
            Loading learner…
          </p>
        ) : null}
        {!selectedEmail && !busy && directory && directory.length > 0 ? (
          <p className="mt-2 text-sm text-[#66727A]">
            Choose a learner from the list, or open one from Accounts.
          </p>
        ) : null}
        {trimmedQuery && !exactMatch && !selectedEmail && !listOpen ? (
          <p className="mt-2 text-sm text-[#66727A]">
            Pick a learner from the suggestions.
          </p>
        ) : null}
      </div>

      {message ? (
        <p className="text-base text-[#8B2E2E]" role="status">
          {message}
        </p>
      ) : null}

      {learner ? (
        <section className="flex flex-col gap-6">
          <div className="rounded-[10px] border border-[#D9E1E5] bg-white p-5">
            <h2 className="text-xl font-semibold text-[#163A59]">
              {learner.first_name || learner.email}
            </h2>
            <p className="mt-1 text-base text-[#24313A]">{learner.email}</p>
            <dl className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-medium text-[#66727A]">Access</dt>
                <dd className="text-base text-[#24313A]">{learner.access_summary}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-[#66727A]">Calibration</dt>
                <dd className="text-base text-[#24313A]">
                  {learner.calibration_summary}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-[#66727A]">Train sessions</dt>
                <dd className="text-base text-[#24313A]">
                  {learner.activity.train_sessions}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-[#66727A]">Review sessions</dt>
                <dd className="text-base text-[#24313A]">
                  {learner.activity.review_sessions}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-[#66727A]">Committed attempts</dt>
                <dd className="text-base text-[#24313A]">
                  {learner.activity.committed_attempts}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-[#66727A]">Review cycles</dt>
                <dd className="text-base text-[#24313A]">
                  {learner.activity.active_review_cycles} active,{" "}
                  {learner.activity.completed_review_cycles} complete
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setShowIds((value) => !value)}
              className="mt-4 text-sm font-medium text-[#0B7F86] underline"
            >
              {showIds ? "Hide technical ids" : "Show technical ids"}
            </button>
            {showIds ? (
              <p className="mt-2 font-mono text-xs text-[#66727A]">
                learner_id: {learner.learner_id}
              </p>
            ) : null}
          </div>

          <div>
            <h3 className="text-lg font-semibold text-[#163A59]">Activity timeline</h3>
            <LearnerActivityTimeline
              email={learner.email}
              showIds={showIds}
              traceBusy={traceBusy}
              onOpenTrace={openTrace}
            />
          </div>
        </section>
      ) : null}

      {trace ? (
        <section className="rounded-[10px] border border-[#0B7F86] bg-[#E8F5F5] p-5">
          <h3 className="text-lg font-semibold text-[#163A59]">Review Trace</h3>
          <p className="mt-2 text-base text-[#24313A]">
            {trace.stage} · {trace.state} · rule set {trace.rule_set_version}
          </p>
          <p className="mt-1 text-sm text-[#24313A]">
            Due {whenLabel(trace.due_at)} · active window ends{" "}
            {whenLabel(trace.active_window_expires_at)}
          </p>
          {trace.paused_duration_ms > 0 || trace.paused_at ? (
            <p className="mt-1 text-sm text-[#24313A]">
              Pause extension {trace.paused_duration_ms} ms
              {trace.paused_at ? ` · paused at ${whenLabel(trace.paused_at)}` : ""}
            </p>
          ) : null}
          {trace.closure_reason ? (
            <p className="mt-2 text-sm text-[#24313A]">
              Outcome: {trace.closure_reason}
            </p>
          ) : null}
          {trace.source_attempt ? (
            <p className="mt-3 text-sm text-[#24313A]">
              Source attempt ({trace.source_attempt.session_type}):{" "}
              {trace.source_attempt.six_state} at{" "}
              {whenLabel(trace.source_attempt.committed_at)}
            </p>
          ) : null}
          {trace.transitions.length > 0 ? (
            <div className="mt-4">
              <h4 className="text-sm font-semibold text-[#163A59]">Transitions</h4>
              <ul className="mt-2 flex flex-col gap-2">
                {trace.transitions.map((row) => (
                  <li key={row.transition_id} className="text-sm text-[#24313A]">
                    {whenLabel(row.occurred_at)}
                    {row.effect ? ` · ${row.effect}` : ""}
                    {showIds ? (
                      <span className="block font-mono text-xs text-[#66727A]">
                        {row.transition_id}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {trace.sessions.length > 0 ? (
            <div className="mt-4">
              <h4 className="text-sm font-semibold text-[#163A59]">Review sessions</h4>
              {trace.sessions.map((session) => (
                <div
                  key={session.session_id}
                  className="mt-3 rounded-[8px] border border-[#D9E1E5] bg-white p-3"
                >
                  <p className="text-sm text-[#24313A]">
                    Started {whenLabel(session.created_at)} · {session.state}
                  </p>
                  {session.order_seed ? (
                    <p className="mt-1 font-mono text-xs text-[#66727A]">
                      order seed: {session.order_seed}
                    </p>
                  ) : null}
                  <ol className="mt-2 list-decimal pl-5 text-sm text-[#24313A]">
                    {session.assignments.map((row) => (
                      <li key={row.position}>
                        {row.kind_label}
                        {row.matches_trace_cycle ? " (this cycle)" : ""}
                        {showIds ? (
                          <span className="block font-mono text-xs text-[#66727A]">
                            {row.question_version_id}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                  {session.deferred_owners.length > 0 ? (
                    <div className="mt-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#66727A]">
                        Due but not selected
                      </p>
                      <ul className="mt-1 list-disc pl-5 text-sm text-[#24313A]">
                        {session.deferred_owners.map((row) => (
                          <li key={row.cycle_id}>
                            {row.stage} due {whenLabel(row.due_at)} · {row.reason_label}
                            {row.cycle_id === trace.cycle_id ? " (this cycle)" : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
          {showIds ? (
            <p className="mt-3 font-mono text-xs text-[#66727A]">cycle_id: {trace.cycle_id}</p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
