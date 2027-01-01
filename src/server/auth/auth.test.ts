import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { getDb } from "../db/client";
import { authRateLimits } from "../db/schema";
import { AUTH_LIMITS, clientIp, hit, pruneRateLimits } from "./rate-limit";
import { checkSignIn } from "./sign-in";
import { EmailTakenError, createUser, findUser } from "./users";

const ada = { email: "ada@example.com", name: "Ada", password: "correct horse battery" };
const from = (ip: string) => new Headers({ "x-forwarded-for": ip });

beforeAll(async () => {
  await createUser(ada);
});

beforeEach(async () => {
  await (await getDb()).delete(authRateLimits);
});

describe("accounts", () => {
  it("refuses a second account with the same email", async () => {
    await expect(createUser(ada)).rejects.toThrow(EmailTakenError);
  });

  it("finds an account without its password", async () => {
    const user = await createUser({ ...ada, email: "grace@example.com" });
    expect(await findUser(user.id)).toEqual({ id: user.id, email: "grace@example.com", name: "Ada" });
    expect(await findUser(crypto.randomUUID())).toBeNull();
  });
});

describe("signing in", () => {
  it("accepts the right password only", async () => {
    expect(await checkSignIn({ email: "ADA@example.com", password: ada.password }, from("1.1.1.1"))).toMatchObject({
      user: { email: ada.email },
    });
    expect(await checkSignIn({ ...ada, password: "wrong" }, from("1.1.1.1"))).toEqual({ problem: "invalid" });
    expect(await checkSignIn({ ...ada, email: "nobody@example.com" }, from("1.1.1.1"))).toEqual({ problem: "invalid" });
    expect(await checkSignIn({}, from("1.1.1.1"))).toEqual({ problem: "invalid" });
  });

  it("limits guesses for one account, whatever address they come from", async () => {
    for (let i = 0; i < AUTH_LIMITS.loginPerEmail.limit; i++) {
      await hit(`login:email:${ada.email}`, AUTH_LIMITS.loginPerEmail);
    }
    expect(await checkSignIn(ada, from("2.2.2.2"))).toEqual({ problem: "limited" });
  });

  it("limits guesses from one address, whatever account they are for", async () => {
    for (let i = 0; i < AUTH_LIMITS.loginPerIp.limit; i++) {
      await hit("login:ip:3.3.3.3", AUTH_LIMITS.loginPerIp);
    }
    expect(await checkSignIn(ada, from("3.3.3.3"))).toEqual({ problem: "limited" });
    expect(await checkSignIn(ada, from("4.4.4.4"))).toHaveProperty("user");
  });

  it("forgets earlier mistakes after signing in", async () => {
    await checkSignIn({ ...ada, password: "wrong" }, from("5.5.5.5"));
    await checkSignIn(ada, from("5.5.5.5"));
    const keys = await (await getDb()).select({ key: authRateLimits.key }).from(authRateLimits);
    expect(keys).toEqual([{ key: "login:ip:5.5.5.5" }]);
  });
});

describe("rate limits", () => {
  const rule = { limit: 2, windowMs: 60_000 };

  it("allows attempts again once the window has passed", async () => {
    const start = Date.now();
    await hit("k", rule, start);
    await hit("k", rule, start);
    expect(await hit("k", rule, start + 30_000)).toEqual({ ok: false, retryAfterSeconds: 30 });
    expect(await hit("k", rule, start + 60_000)).toEqual({ ok: true });
  });

  it("removes old counters", async () => {
    await hit("old", rule, Date.now() - 24 * 60 * 60_000);
    await hit("new", rule);
    await pruneRateLimits();
    expect(await (await getDb()).select({ key: authRateLimits.key }).from(authRateLimits)).toEqual([{ key: "new" }]);
  });

  it("reads the client address from the proxy's headers", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
    expect(clientIp(new Headers({ "x-real-ip": "1.2.3.4" }))).toBe("1.2.3.4");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
