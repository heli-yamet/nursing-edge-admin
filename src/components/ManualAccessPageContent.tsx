"use client";

import { useState } from "react";
import { AdminAccountApprovals } from "@/components/AdminAccountApprovals";
import { AccountsLearnersTable } from "@/components/AccountsLearnersTable";
import { ManualGrantForm } from "@/components/ManualGrantForm";
import { useAdminSession } from "@/components/AdminSessionProvider";

export function ManualAccessPageContent() {
  const session = useAdminSession();
  const isSuperAdmin = session.admin?.role === "SUPER_ADMIN";
  const [reloadKey, setReloadKey] = useState(0);

  return (
    <>
      <h1 className="text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Accounts
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-7 text-[#24313A]">
        Grant learner access to an email that has not paid. No invitation is sent.
        The person registers themselves, and the grant links when they verify that
        email. If they already have an account, it links the next time they sign in.
        Super Admins can approve or reject pending admin registrations below.
      </p>
      <ManualGrantForm onGranted={() => setReloadKey((value) => value + 1)} />
      {isSuperAdmin ? <AdminAccountApprovals /> : null}
      <AccountsLearnersTable reloadKey={reloadKey} />
    </>
  );
}
