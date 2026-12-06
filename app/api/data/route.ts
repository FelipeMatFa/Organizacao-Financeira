import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { serialize } from "@/lib/http";

const collections = [
  "transactions",
  "bills",
  "categories",
  "investments",
  "investmentSnapshots",
  "cards",
  "cardPurchases",
  "accountSettings", // Nova coleção para saldo inicial da conta
] as const;

type CollectionName = (typeof collections)[number];

export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const db = await getDb();
  const month = req.nextUrl.searchParams.get("month");
  const result: Record<string, any[]> = {};

  for (const name of collections) {
    const filter: any = { userId };
    // Transactions agora vêm completas para calcular o saldo total da conta em tempo real
    if (month && name === "bills") {
      filter.dueDate = { $gte: `${month}-01`, $lt: `${nextMonth(month)}-01` };
    }
    result[name] = (
      await db.collection(name).find(filter).sort({ createdAt: -1 }).limit(3000).toArray()
    ).map(serialize);
  }

  return NextResponse.json(result);
}

function nextMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const collection = body.collection as CollectionName;
    const data = body.data;

    if (
      !collections.includes(collection) ||
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
    }

    // Se for atualização de saldo inicial da conta, faz upsert (atualiza ou cria)
    if (collection === "accountSettings") {
      const db = await getDb();
      await db.collection("accountSettings").updateOne(
        { userId },
        {
          $set: {
            initialBalance: Number(data.initialBalance || 0),
            updatedAt: new Date(),
          },
          $setOnInsert: { userId, createdAt: new Date() },
        },
        { upsert: true }
      );
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    const doc = {
      ...data,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    delete (doc as any).id;
    delete (doc as any)._id;

    const result = await (await getDb()).collection(collection).insertOne(doc);

    return NextResponse.json(
      { id: result.insertedId.toString() },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao salvar registro:", error);
    return NextResponse.json(
      { error: "Não foi possível salvar o registro." },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const { collection, id, data } = await req.json();
    if (
      !collections.includes(collection) ||
      !ObjectId.isValid(id) ||
      !data ||
      typeof data !== "object"
    ) {
      return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
    }

    const patch = { ...data, updatedAt: new Date() };
    delete patch.id;
    delete patch.userId;
    delete patch._id;

    const result = await (await getDb())
      .collection(collection)
      .updateOne({ _id: new ObjectId(id), userId }, { $set: patch });

    if (!result.matchedCount) {
      return NextResponse.json({ error: "Registro não encontrado." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Não foi possível atualizar." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  try {
    const { collection, id } = await req.json();
    if (!collections.includes(collection) || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
    }

    const result = await (await getDb())
      .collection(collection)
      .deleteOne({ _id: new ObjectId(id), userId });

    if (!result.deletedCount) {
      return NextResponse.json({ error: "Registro não encontrado." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Não foi possível excluir." }, { status: 400 });
  }
}