"use client";

import { useRouter } from "next/navigation";
import { clearAdminToken } from "@/lib/admin-session";

export function SignOutButton() {
  const router = useRouter();

  function signOut() {
    clearAdminToken();
    router.push("/signin");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      aria-label="Sign out"
      className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[10px] px-2 sm:px-3 text-base font-medium text-[#66727A] hover:bg-[#F7F9FA] hover:text-[#163A59] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B7F86]"
    >
      <IconLogOut />
      <span className="sr-only sm:hidden">Sign out</span>
      <span className="hidden sm:inline">Sign out</span>
    </button>
  );
}

function IconLogOut() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        d="M9.5 7.5V6a2 2 0 0 1 2-2h5.5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H11.5a2 2 0 0 1-2-2v-1.5M5 12h9.5M13.5 9.5 17 12l-3.5 2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}