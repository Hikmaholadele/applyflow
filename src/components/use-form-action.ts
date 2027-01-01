import { useActionState, useEffect, useRef, useTransition, type FormEvent } from "react";
import type { FieldErrors } from "@/lib/validation";

export interface FormState {
  errors?: FieldErrors;
  message?: string;
}

/**
 * Runs a server action for a form and keeps what was typed when it reports a
 * problem. React empties a form after its `action` has run, so with JavaScript
 * the form is submitted from `onSubmit` instead; `action` remains for before
 * the page has loaded completely.
 */
export function useFormAction(action: (state: FormState, data: FormData) => Promise<FormState>) {
  const [state, run] = useActionState(action, {});
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.errors) ref.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    startTransition(() => run(data));
  }

  return { state, pending, form: { ref, action: run, onSubmit, noValidate: true } };
}
