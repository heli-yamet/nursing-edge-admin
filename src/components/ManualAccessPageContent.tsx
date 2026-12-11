"use client";

import { AdminAccountApprovals } from "@/components/AdminAccountApprovals";
import { AccountsLearnersTable } from "@/components/AccountsLearnersTable";
import { ManualGrantForm } from "@/components/ManualGrantForm";
import { useAdminSession } from "@/components/AdminSessionProvider";
import { useAdminLearnersDirectory } from "@/lib/use-admin-learners-directory";

export function ManualAccessPageContent() {
  const session = useAdminSession();
  const isSuperAdmin = session.admin?.role === "SUPER_ADMIN";
  const { learners, error, reload, refreshKey } = useAdminLearnersDirectory();

  return (
    <>
      <h1 className="text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Accounts
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-7 text-[#24313A]">
        Grant learner access to an email that has not paid, or approve access
        requests from the list below. Approved learners receive an invitation to
        register; manual grants without a prior request work the same way once
        approved. If they already have an account, access links the next time they
        sign in. Super Admins can approve or reject pending admin registrations
        here as well.
      </p>
      <ManualGrantForm onGranted={reload} />
      {isSuperAdmin ? <AdminAccountApprovals /> : null}
      <AccountsLearnersTable
        learners={learners}
        error={error}
        refreshKey={refreshKey}
        onReload={reload}
      />
    </>
  );
}