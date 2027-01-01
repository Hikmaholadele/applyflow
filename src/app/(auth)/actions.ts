"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CredentialsSignin } from "next-auth";
import type { FormState } from "@/components/use-form-action";
import { fieldErrors, signInSchema, signUpSchema } from "@/lib/validation";
import { signIn, signOut } from "@/server/auth";
import { AUTH_LIMITS, clientIp, hit } from "@/server/auth/rate-limit";
import { authSecret } from "@/server/auth/secret";
import { EmailTakenError, createUser } from "@/server/auth/users";

const TOO_MANY = "Too many attempts. Wait a few minutes and try again.";

/** Signs in and opens the app, or says why not. */
async function startSession(credentials: { email: string; password: string }): Promise<FormState> {
  try {
    await signIn("credentials", { ...credentials, redirect: false });
  } catch (err) {
    if (!(err instanceof CredentialsSignin)) throw err;
    return { message: err.code === "limited" ? TOO_MANY : "That email and password do not match an account." };
  }
  redirect("/applications");
}

export async function signInAction(_: FormState, data: FormData): Promise<FormState> {
  const parsed = signInSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  return startSession(parsed.data);
}

export async function signUpAction(_: FormState, data: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const limited = await hit(`register:ip:${clientIp(await headers())}`, AUTH_LIMITS.registerPerIp);
  if (!limited.ok) return { message: TOO_MANY };
  // Fails here when the secret is missing, before an account exists that nobody can sign in to.
  authSecret();
  try {
    await createUser(parsed.data);
  } catch (err) {
    if (err instanceof EmailTakenError) return { errors: { email: err.message } };
    throw err;
  }
  return startSession(parsed.data);
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirect: false });
  redirect("/sign-in");
}
