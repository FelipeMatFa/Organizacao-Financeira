import { NextResponse } from "next/server";
export function badRequest(message: string, status = 400) { return NextResponse.json({ error: message }, { status }); }
export function serialize<T extends Record<string, any>>(doc: T) {
  const { _id, ...rest } = doc;
  return { id: _id?.toString(), ...rest };
}
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) throw new Error("Mês inválido.");
  const start = `${month}-01`;
  const endDate = new Date(Date.UTC(y, m, 1));
  const end = `${endDate.getUTCFullYear()}-${String(endDate.getUTCMonth()+1).padStart(2,"0")}-01`;
  return { start, end };
}