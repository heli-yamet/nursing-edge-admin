import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminApi } from "@/lib/site";

export type AdminSession = {
  admin_id: string;
  email: string;
  role: string;
  status: string;
};

async function fetchAdminMe(token: string): Promise<AdminSession | null> {
  const response = await fetch(adminApi("/api/admin/me"), {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const data = (await response.json()) as {
    ok?: boolean;
    admin?: AdminSession;
  };
  if (!data.ok || !data.admin) {
    return null;
  }
  return data.admin;
}

export function safeAdminNextPath(next: string | null | undefined): string | null {
  if (!next) {
    return null;
  }
  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return null;
  }
  return trimmed;
}

export async function requireAdmin(): Promise<{
  admin: AdminSession;
  token: string;
}> {
  const token = (await cookies()).get("admin_token")?.value;
  if (!token) {
    redirect("/signin");
  }
  const admin = await fetchAdminMe(token);
  if (!admin) {
    redirect("/signin");
  }
  return { admin, token };
}

export async function requireAdminOrRedirectSignIn(
  nextPath: string,
): Promise<{ admin: AdminSession; token: string }> {
  const safeNext = safeAdminNextPath(nextPath) ?? "/dashboard";
  const token = (await cookies()).get("admin_token")?.value;
  if (!token) {
    redirect(`/signin?next=${encodeURIComponent(safeNext)}`);
  }
  const admin = await fetchAdminMe(token);
  if (!admin) {
    redirect(`/signin?next=${encodeURIComponent(safeNext)}`);
  }
  return { admin, token };
}

export async function redirectSignedInAdmin(
  next?: string | null,
): Promise<void> {
  const token = (await cookies()).get("admin_token")?.value;
  if (!token) {
    return;
  }
  const admin = await fetchAdminMe(token);
  if (admin) {
    redirect(safeAdminNextPath(next) ?? "/dashboard");
  }
}