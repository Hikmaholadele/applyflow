"use client";

import { useRef } from "react";
import { FormMessage, buttonStyles } from "@/components/ui";
import { useFormAction, type FormState } from "@/components/use-form-action";

interface Props {
  /** What is deleted, such as "application". */
  noun: string;
  /** What else is lost with it. */
  warning: string;
  /** Answers only when something went wrong; otherwise it leads to another page. */
  action: () => Promise<FormState | void>;
}

export function DeleteButton({ noun, warning, action }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { state, pending, form } = useFormAction(async () => (await action()) ?? {});
  return (
    <>
      <button type="button" className={`${buttonStyles.danger} w-full`} onClick={() => dialog.current?.showModal()}>
        Delete {noun}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="delete-title"
        className="m-auto max-w-sm rounded-xl border border-border bg-surface p-6 text-fg backdrop:bg-black/50"
      >
        <h2 id="delete-title" className="text-lg font-semibold">
          Delete this {noun}?
        </h2>
        <p className="mt-2 text-sm text-muted">{warning} This cannot be undone.</p>
        <form {...form} className="mt-5 space-y-5">
          <FormMessage>{state.message}</FormMessage>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" autoFocus className={buttonStyles.secondary} onClick={() => dialog.current?.close()}>
              Keep it
            </button>
            <button className={buttonStyles.danger} aria-disabled={pending}>
              {pending ? "Deleting…" : "Delete"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
