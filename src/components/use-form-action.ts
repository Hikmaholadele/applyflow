import { unstable_rethrow } from "next/navigation";
import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import type { FieldErrors } from "@/lib/validation";

export interface FormState {
  errors?: FieldErrors;
  message?: string;
}

/** Without a connection, or when the server fails, nobody knows whether the change arrived. */
export const NO_ANSWER = "There was no answer from the server. Check your connection and try again.";

/**
 * Runs a server action for a form and keeps what was typed when it reports a
 * problem or cannot be reached. React empties a form after its `action` has
 * run, and replaces the page when it fails, so with JavaScript the form is
 * submitted from `onSubmit` instead; `action` remains for before the page has
 * loaded completely.
 */
export function useFormAction(action: (state: FormState, data: FormData) => Promise<FormState>) {
  const [initial, formAction] = useActionState(action, {});
  const [answer, setAnswer] = useState<FormState>();
  const state = answer ?? initial;
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.errors) ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    // The message is above the fields, the button that was pressed below them.
    else if (state.message) ref.current?.querySelector("[role=alert]")?.scrollIntoView({ block: "nearest" });
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    // With the button, whose value can say what the form is about.
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(async () => {
      let next: FormState;
      try {
        next = await action(state, data);
      } catch (error) {
        // Saved: let the redirect happen.
        unstable_rethrow(error);
        next = { message: NO_ANSWER };
      }
      startTransition(() => setAnswer(next));
    });
  }

  return { state, pending, form: { ref, action: formAction, onSubmit, noValidate: true } };
}
