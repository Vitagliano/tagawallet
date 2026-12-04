import { attachDatabasePool } from "@vercel/functions";
import { MongoClient, type Db } from "mongodb";
import { ensureIndexes } from "./indexes";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("MONGODB_URI is not set");

const isServerless = !!process.env.VERCEL;

function isLocalMongoUri (connectionUri: string): boolean {
  try {
    const { hostname } = new URL(connectionUri.replace(/^mongodb\+srv:/, "https:").replace(/^mongodb:/, "http:"));
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
  } catch {
    return false;
  }
}

const globalForMongo = globalThis as unknown as {
  __mongoClient?: MongoClient;
  __mongoReady?: Promise<Db>;
};

if (!globalForMongo.__mongoClient) {
  const client = new MongoClient(uri, {
    maxPoolSize: isServerless ? 5 : 10,
    minPoolSize: 0,
    maxIdleTimeMS: 5_000,
    connectTimeoutMS: 5_000,
    serverSelectionTimeoutMS: 5_000,
  });
  attachDatabasePool(client);
  globalForMongo.__mongoClient = client;
}

/** Shared client for Better Auth and the rest of the app. */
export const mongoClient = globalForMongo.__mongoClient;

export const mongoDb = mongoClient.db();

async function ready (): Promise<Db> {
  await mongoClient.connect();
  // Never run DDL/migrations on serverless cold starts; local dev/e2e and explicit script runs only.
  if (!isServerless && (isLocalMongoUri(uri!) || process.env.ENSURE_INDEXES === "1")) {
    await ensureIndexes(mongoDb);
  }
  return mongoDb;
}

export function getDb (): Promise<Db> {
  globalForMongo.__mongoReady ??= ready().catch((err) => {
    globalForMongo.__mongoReady = undefined;
    throw err;
  });
  return globalForMongo.__mongoReady;
}
