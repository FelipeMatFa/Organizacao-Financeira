import { MongoClient, Db } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("Defina MONGODB_URI no ambiente.");
const globalForMongo = globalThis as typeof globalThis & { mongo?: Promise<MongoClient> };
const clientPromise = globalForMongo.mongo ?? new MongoClient(uri).connect();
if (process.env.NODE_ENV !== "production") globalForMongo.mongo = clientPromise;

export async function getDb(): Promise<Db> {
  const client = await clientPromise;
  return client.db(process.env.MONGODB_DB || "organizador_financeiro");
}

export async function ensureIndexes() {
  const db = await getDb();
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("transactions").createIndex({ userId: 1, date: -1 }),
    db.collection("bills").createIndex({ userId: 1, dueDate: 1 }),
    db.collection("categories").createIndex({ userId: 1, name: 1 }, { unique: true }),
    db.collection("investments").createIndex({ userId: 1, updatedAt: -1 }),
    db.collection("investmentSnapshots").createIndex({ userId: 1, month: 1 }, { unique: true }),
    db.collection("cards").createIndex({ userId: 1 }),
    db.collection("cardPurchases").createIndex({ userId: 1, cardId: 1, purchaseDate: -1 })
  ]);
}