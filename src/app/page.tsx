import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonStyles } from "@/components/ui";
import { currentUser } from "@/server/auth";

export default async function HomePage() {
  if (await currentUser()) redirect("/applications");
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-10">
      <p className="text-lg font-semibold">ApplyFlow</p>
      <h1 className="mt-6 text-4xl font-semibold tracking-tight text-balance">Your job search, in one place.</h1>
      <p className="mt-4 text-lg text-muted">
        Record every application, see which stage it has reached, and keep the history of how it got there.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/sign-up" className={buttonStyles.primary}>
          Create an account
        </Link>
        <Link href="/sign-in" className={buttonStyles.secondary}>
          Sign in
        </Link>
      </div>
    </main>
  );
}
