import Link from "next/link";
import { buttonStyles, cardStyles } from "@/components/ui";

const VIEWS = [
  { view: "list", label: "List", href: "/applications" },
  { view: "board", label: "Board", href: "/applications/board" },
] as const;

export function ApplicationsHeader({ view: current }: { view: "list" | "board" }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl font-semibold">Applications</h1>
        <nav aria-label="View">
          <ul className="flex rounded-lg border border-border bg-surface p-0.5 text-sm">
            {VIEWS.map(({ view, label, href }) => (
              <li key={view}>
                <Link
                  href={href}
                  aria-current={view === current ? "page" : undefined}
                  className="inline-flex min-h-9 items-center rounded-md px-3 hover:bg-surface-2 aria-[current=page]:bg-accent aria-[current=page]:text-accent-fg"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <Link href="/applications/new" className={buttonStyles.primary}>
        Add application
      </Link>
    </div>
  );
}

export function NoApplications() {
  return (
    <div className={`${cardStyles} px-6 py-12 text-center`}>
      <h2 className="text-lg font-semibold">No applications yet</h2>
      <p className="mt-2 text-muted">Add the first one, even if you are still preparing it.</p>
    </div>
  );
}
