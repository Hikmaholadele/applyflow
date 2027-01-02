"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SECTIONS = [
  { label: "Applications", href: "/applications" },
  { label: "Companies", href: "/companies" },
  { label: "Contacts", href: "/contacts" },
];

/** On a phone this is a row of its own below the name of the app. */
export function MainNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="order-last -mx-2 w-full sm:order-none sm:mx-0 sm:w-auto">
      <ul className="flex text-sm">
        {SECTIONS.map(({ label, href }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={path === href ? "page" : path.startsWith(`${href}/`) ? "true" : undefined}
              className="inline-flex min-h-10 items-center rounded-lg px-2 hover:bg-surface-2 aria-[current]:font-semibold aria-[current]:underline aria-[current]:decoration-2 aria-[current]:underline-offset-4"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
