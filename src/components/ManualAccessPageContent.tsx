"use client";

import { AdminAccountApprovals } from "@/components/AdminAccountApprovals";
import { AccessGrantsPanel } from "@/components/AccessGrantsPanel";
import { ManualGrantForm } from "@/components/ManualGrantForm";
import { useAdminSession } from "@/components/AdminSessionProvider";

export function ManualAccessPageContent() {
  const session = useAdminSession();
  const isSuperAdmin = session.admin?.role === "SUPER_ADMIN";

  return (
    <>
      <h1 className="text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Manual access
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-7 text-[#24313A]">
        Grant learner access to an email that has not paid. No invitation is sent.
        The person registers themselves, and the grant links when they verify that
        email. If they already have an account, it links the next time they sign in.
        Super Admins can approve or reject pending admin registrations below.
      </p>
      <ManualGrantForm />
      {isSuperAdmin ? <AdminAccountApprovals /> : null}
      <AccessGrantsPanel />
    </>
  );
}