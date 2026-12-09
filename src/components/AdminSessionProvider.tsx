"use client";

import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { adminFetch, readAdminToken } from "@/lib/admin-session";

export type AdminSession = {
  admin_id: string;
  email: string;
  role: string;
  status: string;
};

type SessionState =
  | { phase: "loading"; admin: null }
  | { phase: "ready"; admin: AdminSession }
  | { phase: "unauthorized"; admin: null };

const AdminSessionContext = createContext<{
  state: SessionState;
  refresh: () => Promise<void>;
} | null>(null);

function adminReturnPath(pathname: string, searchParams: URLSearchParams): string {
  const query = searchParams.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function AdminSessionProviderInner({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const returnPath = adminReturnPath(pathname, searchParams);
  const [state, setState] = useState<SessionState>({
    phase: "loading",
    admin: null,
  });

  const refresh = useCallback(async () => {
    if (!readAdminToken()) {
      setState({ phase: "unauthorized", admin: null });
      const next = returnPath
        ? `?next=${encodeURIComponent(returnPath)}`
        : "";
      router.replace(`/signin${next}`);
      return;
    }
    try {
      const response = await adminFetch("/api/admin/me");
      const data = (await response.json()) as {
        ok?: boolean;
        admin?: AdminSession;
      };
      if (!data.ok || !data.admin) {
        setState({ phase: "unauthorized", admin: null });
        const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
        router.replace(`/signin${next}`);
        return;
      }
      setState({ phase: "ready", admin: data.admin });
    } catch {
      setState({ phase: "unauthorized", admin: null });
      const next = returnPath
        ? `?next=${encodeURIComponent(returnPath)}`
        : "";
      router.replace(`/signin${next}`);
    }
  }, [returnPath, router]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(() => ({ state, refresh }), [state, refresh]);

  return (
    <AdminSessionContext.Provider value={value}>
      {children}
    </AdminSessionContext.Provider>
  );
}

export function AdminSessionProvider({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <AdminSessionProviderInner>{children}</AdminSessionProviderInner>
    </Suspense>
  );
}

export function useAdminSession(): SessionState & { refresh: () => Promise<void> } {
  const context = useContext(AdminSessionContext);
  if (!context) {
    throw new Error("useAdminSession requires AdminSessionProvider");
  }
  return { ...context.state, refresh: context.refresh };
}