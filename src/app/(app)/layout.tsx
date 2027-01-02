import Link from "next/link";
import type { ReactNode } from "react";
import { requireUser } from "@/server/auth";
import { signOutAction } from "../(auth)/actions";
import { MainNav } from "./main-nav";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl in-[body:has([data-wide])]:max-w-none flex-wrap items-center gap-x-6 px-4 py-2">
          <Link href="/applications" className="font-semibold">
            ApplyFlow
          </Link>
          <MainNav />
          <form action={signOutAction} className="ml-auto flex min-w-0 items-center gap-3 text-sm">
            <span className="truncate text-muted">{user.name}</span>
            <button className="min-h-10 rounded-lg px-2 whitespace-nowrap underline">Sign out</button>
          </form>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-5xl in-[body:has([data-wide])]:max-w-none px-4 py-6 outline-none">
        {children}
      </main>
    </>
  );
}
