"use client";

import { FormMessage, TextField, buttonStyles } from "@/components/ui";
import { useFormAction } from "@/components/use-form-action";
import { signInAction, signUpAction } from "./actions";

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const signingUp = mode === "sign-up";
  const { state, pending, form } = useFormAction(signingUp ? signUpAction : signInAction);
  return (
    <form {...form} className="space-y-4">
      <FormMessage>{state.message}</FormMessage>
      {signingUp && <TextField label="Name" name="name" autoComplete="name" required error={state.errors?.name} />}
      <TextField label="Email" name="email" type="email" autoComplete="email" required error={state.errors?.email} />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete={signingUp ? "new-password" : "current-password"}
        hint={signingUp ? "At least 8 characters." : undefined}
        required
        error={state.errors?.password}
      />
      <button className={`${buttonStyles.primary} w-full`} aria-disabled={pending}>
        {signingUp ? (pending ? "Creating account…" : "Create account") : pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
