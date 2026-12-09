import type { Metadata } from "next";
import { Suspense } from "react";
import { RequestProcessPanel } from "@/components/RequestProcessPanel";
import { requireAdminOrRedirectSignIn } from "@/lib/admin-gate";

export const metadata: Metadata = {
  title: "Process access request",
};

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default async function RequestProcessPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const token = params.token?.trim() ?? "";
  const nextPath = token
    ? `/request-process?token=${encodeURIComponent(token)}`
    : "/request-process";
  await requireAdminOrRedirectSignIn(nextPath);

  return (
    <main className="mx-auto w-full max-w-[760px] px-5 py-12 sm:px-6 sm:py-16">
      <h1 className="text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Access request
      </h1>
      <p className="mt-3 max-w-xl text-base leading-7 text-[#24313A]">
        Review the details below, then confirm your decision.
      </p>
      <Suspense fallback={<p className="mt-6 text-[#66727A]">Loading…</p>}>
        <RequestProcessPanel />
      </Suspense>
    </main>
  );
}