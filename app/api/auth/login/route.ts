
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { createSession } from "@/lib/auth";

async function verifyCaptcha(token: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  if (!secret || !token) {
    return false;
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
    });

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body,
        cache: "no-store",
      }
    );

    if (!res.ok) return false;

    const result = await res.json();

    return result.success === true;
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const { email, password, captchaToken } = await req.json();

    const validCaptcha = await verifyCaptcha(
      String(captchaToken || "")
    );

    if (!validCaptcha) {
      return NextResponse.json(
        { error: "Verificação antirrobô inválida ou expirada." },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email || "").trim().toLowerCase();

    const user = await (
      await getDb()
    )
      .collection("users")
      .findOne({ email: normalizedEmail });

    if (
      !user ||
      !(await bcrypt.compare(String(password || ""), user.passwordHash))
    ) {
      return NextResponse.json(
        { error: "E-mail ou senha incorretos." },
        { status: 401 }
      );
    }

    await createSession(user._id);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível entrar." },
      { status: 500 }
    );
  }
}
