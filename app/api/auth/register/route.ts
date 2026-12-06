import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { ObjectId } from "mongodb";

async function verifyCaptcha(token: string) {
  if (!process.env.TURNSTILE_SECRET_KEY) return process.env.NODE_ENV !== "production";
  const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY, response: token });
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const data = await res.json();
  return data.success === true;
}
export async function POST(req: NextRequest) {
  try {
    const { name, email, password, captchaToken } = await req.json();
    if (!name?.trim() || !email?.trim() || !password || password.length < 10) return NextResponse.json({ error: "Informe nome, e-mail e senha com pelo menos 10 caracteres." }, { status: 400 });
    if (!(await verifyCaptcha(captchaToken || ""))) return NextResponse.json({ error: "Verificação ant robô não validada." }, { status: 400 });
    const db = await getDb();
    const normalizedEmail = String(email).trim().toLowerCase();
    if (await db.collection("users").findOne({ email: normalizedEmail })) return NextResponse.json({ error: "Este e-mail já está cadastrado." }, { status: 409 });
    const result = await db.collection("users").insertOne({ name: String(name).trim(), email: normalizedEmail, passwordHash: await bcrypt.hash(password, 12), createdAt: new Date() });
    await createSession(result.insertedId);
    return NextResponse.json({ ok: true });
  } catch { return NextResponse.json({ error: "Não foi possível criar a conta." }, { status: 500 }); }
}