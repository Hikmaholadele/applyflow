import "server-only";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "../db/client";
import { users } from "../db/schema";

const BCRYPT_COST = 12;
// Compared against when the email is unknown, so both paths take as long.
const DUMMY_HASH = "$2b$12$qyLTj6/WbhV/1UiE9t0aU.AGpHSAvmJ1zPziemqxLoE4cqiM/BfJG";

export interface PublicUser {
  id: string;
  email: string;
  name: string;
}

const publicColumns = { id: users.id, email: users.email, name: users.name };

export class EmailTakenError extends Error {
  constructor() {
    super("An account with this email already exists.");
  }
}

export async function createUser(input: { email: string; name: string; password: string }): Promise<PublicUser> {
  const db = await getDb();
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);
  const [user] = await db
    .insert(users)
    .values({ email: input.email, name: input.name, passwordHash })
    .onConflictDoNothing({ target: users.email })
    .returning(publicColumns);
  if (!user) throw new EmailTakenError();
  return user;
}

export async function verifyCredentials(email: string, password: string): Promise<PublicUser | null> {
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  return user && ok ? { id: user.id, email: user.email, name: user.name } : null;
}

export async function findUser(id: string): Promise<PublicUser | null> {
  const db = await getDb();
  const [user] = await db.select(publicColumns).from(users).where(eq(users.id, id)).limit(1);
  return user ?? null;
}
