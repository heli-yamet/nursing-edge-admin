"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

export type InfiniteAdminPage<T> = {
  items: T[];
  next_cursor: string | null;
};

type Status = "idle" | "loading" | "ready" | "error";

export function useInfiniteAdminLoad<T>(input: {
  enabled: boolean;
  resetKey: string;
  getItemId: (item: T) => string;
  fetchPage: (
    cursor: string | null,
    signal: AbortSignal,
  ) => Promise<InfiniteAdminPage<T>>;
  rootRef?: RefObject<Element | null>;
}): {
  items: T[];
  status: Status;
  loadingMore: boolean;
  hasMore: boolean;
  error: string;
  reload: () => void;
  sentinelRef: RefObject<HTMLDivElement | null>;
} {
  const [items, setItems] = useState<T[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState("");
  const nextCursorRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const reloadTokenRef = useRef(0);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const getItemId = input.getItemId;
  const fetchPage = input.fetchPage;

  const appendUnique = useCallback(
    (previous: T[], incoming: T[]) => {
      if (incoming.length === 0) {
        return previous;
      }
      const seen = new Set(previous.map((item) => getItemId(item)));
      const merged = [...previous];
      for (const item of incoming) {
        const id = getItemId(item);
        if (seen.has(id)) {
          continue;
        }
        seen.add(id);
        merged.push(item);
      }
      return merged;
    },
    [getItemId],
  );

  const inFlightRef = useRef(false);

  const loadNext = useCallback(
    async (cursor: string | null, mode: "reset" | "more") => {
      if (mode === "more") {
        if (inFlightRef.current || !cursor) {
          return;
        }
      }
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const token = reloadTokenRef.current;
      inFlightRef.current = true;

      if (mode === "reset") {
        setStatus("loading");
        setLoadingMore(false);
        setError("");
        setItems([]);
        setHasMore(false);
        nextCursorRef.current = null;
      } else {
        setLoadingMore(true);
      }

      try {
        const page = await fetchPage(cursor, controller.signal);
        if (controller.signal.aborted || token !== reloadTokenRef.current) {
          return;
        }
        setItems((current) =>
          mode === "reset"
            ? appendUnique([], page.items)
            : appendUnique(current, page.items),
        );
        nextCursorRef.current = page.next_cursor;
        setHasMore(page.next_cursor !== null);
        setStatus("ready");
        setError("");
      } catch {
        if (controller.signal.aborted || token !== reloadTokenRef.current) {
          return;
        }
        setStatus("error");
        setError("Could not load this page. Try again.");
      } finally {
        inFlightRef.current = false;
        if (!controller.signal.aborted && token === reloadTokenRef.current) {
          setLoadingMore(false);
        }
      }
    },
    [appendUnique, fetchPage],
  );

  const reload = useCallback(() => {
    reloadTokenRef.current += 1;
    void loadNext(null, "reset");
  }, [loadNext]);

  useEffect(() => {
    if (!input.enabled) {
      abortRef.current?.abort();
      setStatus("idle");
      setItems([]);
      setHasMore(false);
      setError("");
      nextCursorRef.current = null;
      return;
    }
    reloadTokenRef.current += 1;
    void loadNext(null, "reset");
    return () => {
      abortRef.current?.abort();
    };
  }, [input.enabled, input.resetKey, loadNext]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !input.enabled || status !== "ready" || !hasMore || loadingMore) {
      return;
    }
    const root = input.rootRef?.current ?? null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) {
          return;
        }
        if (loadingMore || !hasMore) {
          return;
        }
        void loadNext(nextCursorRef.current, "more");
      },
      { root, rootMargin: "160px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    hasMore,
    input.enabled,
    input.rootRef,
    loadNext,
    loadingMore,
    status,
    items.length,
  ]);

  return {
    items,
    status,
    loadingMore,
    hasMore,
    error,
    reload,
    sentinelRef,
  };
}