import Link from "next/link";
import { buttonStyles } from "./ui";

/** Anything that is not a page of the list becomes the nearest one that is. */
export function pageOf(param: unknown, total: number, pageSize: number): { page: number; pages: number } {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return { pages, page: Math.min(pages, Math.max(1, Math.trunc(Number(param)) || 1)) };
}

export function PageLinks({ page, pages, url }: { page: number; pages: number; url: (page: number) => string }) {
  if (pages === 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-center gap-4 text-sm">
      {page > 1 && (
        <Link href={url(page - 1)} className={buttonStyles.secondary}>
          Previous
        </Link>
      )}
      <span>
        Page {page} of {pages}
      </span>
      {page < pages && (
        <Link href={url(page + 1)} className={buttonStyles.secondary}>
          Next
        </Link>
      )}
    </nav>
  );
}
