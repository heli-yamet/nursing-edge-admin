import { AdminAuthForm } from "@/components/AdminAuthForm";
import { redirectSignedInAdmin } from "@/lib/admin-gate";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  await redirectSignedInAdmin();
  return (
    <main className="mx-auto w-full max-w-[760px] px-5 py-12 sm:px-6 sm:py-16">
      <p className="text-sm font-medium tracking-wide text-[#0B7F86]">
        Product Owner
      </p>
      <h1 className="mt-2 text-[28px] leading-tight font-semibold text-[#163A59] sm:text-[32px]">
        Register
      </h1>
      <p className="mt-3 max-w-xl text-base leading-7 text-[#24313A]">
        Create an admin account. After verification, sign in. Non-Super Admin
        accounts stay pending until Super Admin approval.
      </p>
      <AdminAuthForm mode="signup" />
    </main>
  );
}
