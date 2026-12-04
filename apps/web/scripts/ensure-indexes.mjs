import { MongoClient } from "mongodb";
import { ensureIndexes } from "../src/lib/indexes.ts";

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error("MONGODB_URI is not set. Set it in env or apps/web/.env.local.");
  process.exit(1);
}

const client = new MongoClient(uri, { maxPoolSize: 2, serverSelectionTimeoutMS: 10_000 });
try {
  await client.connect();
  await ensureIndexes(client.db());
  console.log("MongoDB indexes ensured.");
} finally {
  await client.close();
}
