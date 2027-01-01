import "server-only";
import { signInSchema } from "@/lib/validation";
import { AUTH_LIMITS, clear, clientIp, hit } from "./rate-limit";
import { verifyCredentials, type PublicUser } from "./users";

export type SignInResult = { user: PublicUser } | { problem: "invalid" } | { problem: "limited" };

/** Checks an email and password. Every path that signs someone in goes through here, so the limits always apply. */
export async function checkSignIn(
  credentials: unknown,
  headers: { get(name: string): string | null },
): Promise<SignInResult> {
  const parsed = signInSchema.safeParse(credentials);
  if (!parsed.success) return { problem: "invalid" };
  const { email, password } = parsed.data;

  const emailKey = `login:email:${email}`;
  const byIp = await hit(`login:ip:${clientIp(headers)}`, AUTH_LIMITS.loginPerIp);
  if (!byIp.ok) return { problem: "limited" };
  const byEmail = await hit(emailKey, AUTH_LIMITS.loginPerEmail);
  if (!byEmail.ok) return { problem: "limited" };

  const user = await verifyCredentials(email, password);
  if (!user) return { problem: "invalid" };
  await clear(emailKey);
  return { user };
}
