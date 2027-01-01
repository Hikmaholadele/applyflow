import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/ui";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-2xl font-semibold">Nothing here</h1>
      <p className="mt-2 mb-6 text-muted">This page does not exist, or it was deleted.</p>
      <Link href="/" className={buttonStyles.secondary}>
        Go to ApplyFlow
      </Link>
    </div>
  );
}
