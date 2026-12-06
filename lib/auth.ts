import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { ObjectId } from "mongodb";

const secret = new TextEncoder().encode(process.env.JWT_SECRET || "development-only-change-this-secret-please");
const COOKIE = "of_session";

export async function createSession(userId: ObjectId) {
  const token = await new SignJWT({ uid: userId.toString() })
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("7d").sign(secret);
  cookies().set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function getUserId(): Promise<ObjectId | null> {
  const token = cookies().get(COOKIE)?.value;
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, secret); return typeof payload.uid === "string" ? new ObjectId(payload.uid) : null; }
  catch { return null; }
}
export function clearSession() { cookies().delete(COOKIE); }