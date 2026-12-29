import { Buffer } from "node:buffer";
import { createHmac, pbkdf2, timingSafeEqual } from "node:crypto";
import { withTransaction } from "./db";
import { setting } from "./request-context";

export const sessionName = "milk_yeller_session";
const lifetime = 8 * 60 * 60;

export async function verifyPassword(password: string, salt: string, hash: string) {
  if (!salt || !/^[\da-f]{1024}$/i.test(hash)) return false;
  // Payload passes the hex salt as a string, without decoding it to bytes.
  const derived = await new Promise<Buffer>((resolve, reject) =>
    pbkdf2(password, salt, 25000, 512, "sha256", (error, result) =>
      error ? reject(error) : resolve(result),
    ),
  );
  return timingSafeEqual(derived, Buffer.from(hash, "hex"));
}

type Account = {
  id: number;
  salt: string | null;
  hash: string | null;
  locked: boolean;
};

export function authenticate(email: string, password: string) {
  return withTransaction(async (client) => {
    const {
      rows: [user],
    } = await client.query<Account>(
      `SELECT id, salt, hash, (login_attempts >= 5 AND lock_until > NOW()) AS locked
       FROM users WHERE lower(email) = $1 FOR UPDATE`,
      [email.trim().toLowerCase()],
    );
    if (user?.locked) return null;

    const valid = await verifyPassword(
      password,
      user?.salt || "0".repeat(64),
      user?.hash || "0".repeat(1024),
    );
    if (!user) return null;
    if (!valid || !user.salt || !user.hash) {
      await client.query(
        `UPDATE users SET
           login_attempts = CASE WHEN lock_until <= NOW() THEN 1 ELSE COALESCE(login_attempts,0) + 1 END,
           lock_until = CASE WHEN lock_until <= NOW() THEN NULL
                             WHEN login_attempts >= 4 THEN NOW() + interval '10 minutes' END,
           updated_at = NOW()
         WHERE id = $1`,
        [user.id],
      );
      return null;
    }
    await client.query(
      "UPDATE users SET login_attempts = 0, lock_until = NULL, updated_at = NOW() WHERE id = $1",
      [user.id],
    );
    return user.id;
  });
}

function signature(payload: string) {
  const key = setting("SESSION_SECRET") || setting("PAYLOAD_SECRET");
  if (!key) throw new Error("Session signing is not configured.");
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function createSession(id: number) {
  const payload = `${id}.${Math.floor(Date.now() / 1000) + lifetime}`;
  return `${payload}.${signature(payload)}`;
}

export function verifySession(token?: string) {
  if (!token || !/^[1-9]\d{0,9}\.\d{10}\.[a-zA-Z0-9_-]{43}$/.test(token)) return null;
  const [id, expires, mac] = token.split(".");
  if (Number(expires) <= Date.now() / 1000) return null;
  const expected = signature(`${id}.${expires}`);
  return timingSafeEqual(Buffer.from(mac), Buffer.from(expected)) ? Number(id) : null;
}

export function sessionCookie(id?: number) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${sessionName}=${id ? createSession(id) : ""}; Path=/; Max-Age=${id ? lifetime : 0}; HttpOnly; SameSite=Lax${secure}`;
}
