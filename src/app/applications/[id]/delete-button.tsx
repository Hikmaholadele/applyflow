"use client";

import { useRef } from "react";
import { buttonStyles } from "@/components/ui";

export function DeleteButton({ action }: { action: () => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={`${buttonStyles.danger} w-full`} onClick={() => dialog.current?.showModal()}>
        Delete application
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        className="m-auto max-w-sm rounded-xl border border-border bg-surface p-6 text-fg backdrop:bg-black/50"
      >
        <h2 id="delete-title" className="text-lg font-semibold">
          Delete this application?
        </h2>
        <p className="mt-2 text-sm text-muted">Its notes and stage history are deleted too. This cannot be undone.</p>
        <form action={action} className="mt-5 flex flex-wrap justify-end gap-3">
          <button type="button" autoFocus className={buttonStyles.secondary} onClick={() => dialog.current?.close()}>
            Keep it
          </button>
          <button className={buttonStyles.danger}>Delete</button>
        </form>
      </dialog>
    </>
  );
}
