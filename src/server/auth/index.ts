import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { authSecret } from "./secret";
import { checkSignIn } from "./sign-in";
import { findUser, type PublicUser } from "./users";

export class TooManyAttempts extends CredentialsSignin {
  code = "limited";
}

/**
 * Auth.js, used through its server functions only. Its HTTP routes are not
 * mounted: signing in and out are server actions, which Next.js protects
 * against cross-site requests.
 */
const nextAuth = NextAuth(() => ({
  secret: authSecret(),
  trustHost: true,
  // Credentials sign-in supports encrypted cookies only, not database sessions.
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: "/sign-in" },
  logger: {
    error(error) {
      // A wrong password is not a fault of the server, and the person is told.
      if (!(error instanceof CredentialsSignin)) console.error(error);
    },
  },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials, request) {
        const result = await checkSignIn(credentials, request.headers);
        if ("user" in result) return result.user;
        if (result.problem === "limited") throw new TooManyAttempts();
        return null;
      },
    }),
  ],
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
}));

export const { signIn, signOut } = nextAuth;

/** The signed-in account, or null. Read from the database, so a deleted account is signed out at once. */
export const currentUser = cache(async (): Promise<PublicUser | null> => {
  const session = await nextAuth.auth();
  return session?.user?.id ? findUser(session.user.id) : null;
});

/** For every page and action that works with someone's data. */
export async function requireUser(): Promise<PublicUser> {
  const user = await currentUser();
  if (!user) redirect("/sign-in");
  return user;
}
