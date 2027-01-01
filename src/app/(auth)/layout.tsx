import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { cardStyles } from "@/components/ui";
import { currentUser } from "@/server/auth";

export default async function AuthLayout({ children }: { children: ReactNode }) {
  if (await currentUser()) redirect("/applications");
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-4 py-10">
      <Link href="/" className="mb-6 self-center text-lg font-semibold">
        ApplyFlow
      </Link>
      <div className={`${cardStyles} p-6`}>{children}</div>
    </main>
  );
}
