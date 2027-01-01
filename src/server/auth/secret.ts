import "server-only";

/** The key that protects session cookies. Throws in production when it is missing or weak. */
export function authSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters.");
  }
  // Development and tests only: a fixed key so sessions survive restarts.
  return "applyflow-development-secret-do-not-use-in-production";
}
