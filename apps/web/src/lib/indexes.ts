import type { Db, IndexDescription } from "mongodb";

const COLLECTION_INDEXES: ReadonlyArray<readonly [string, IndexDescription[]]> = [
  ["users", [
    // Partial: X and wallet sign-ins have no email.
    { key: { email: 1 }, unique: true, partialFilterExpression: { email: { $type: "string" } } },
    { key: { "identities.provider": 1, "identities.subject": 1 } },
    { key: { handle: 1 }, unique: true, partialFilterExpression: { handle: { $type: "string" } } },
  ]],
  // Extension bearer sessions (web sessions live in Better Auth's `session` collection).
  ["sessions", [
    { key: { tokenHash: 1 }, unique: true },
    { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
    { key: { userId: 1 } },
  ]],
  ["session", [
    { key: { token: 1 }, unique: true },
    { key: { userId: 1 } },
    { key: { expiresAt: 1 } },
  ]],
  ["account", [
    { key: { userId: 1 } },
    { key: { providerId: 1, accountId: 1 }, unique: true },
  ]],
  ["verification", [
    { key: { identifier: 1 } },
    { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
  ]],
  ["tokens", [
    { key: { tokenHash: 1 }, unique: true },
    { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
  ]],
  ["rate_limits", [
    { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
  ]],
  ["lists", [
    { key: { ownerId: 1, updatedAt: -1 } },
    { key: { "collaborators.userId": 1 } },
  ]],
  ["wallets", [
    { key: { ownerId: 1, chain: 1, normalizedAddress: 1 }, unique: true },
    { key: { ownerId: 1, updatedAt: -1 } },
    { key: { normalizedAddress: 1 } },
    { key: { displayLabel: "text" } },
  ]],
  ["wallet_list_memberships", [
    { key: { listId: 1, walletId: 1 }, unique: true },
    { key: { walletId: 1 } },
  ]],
  ["wallet_entity_links", [
    { key: { walletId: 1, entityId: 1 }, unique: true },
    { key: { entityId: 1 } },
  ]],
  ["entities", [
    { key: { ownerId: 1, updatedAt: -1 } },
    { key: { name: "text" } },
    { key: { slug: 1 }, unique: true, partialFilterExpression: { slug: { $type: "string" } } },
  ]],
  ["reports", [
    { key: { targetType: 1, targetId: 1, status: 1 } },
    { key: { status: 1, createdAt: -1 } },
  ]],
  ["verifications", [
    { key: { entityId: 1 } },
  ]],
  ["activity", [
    { key: { listId: 1, createdAt: -1 } },
  ]],
  ["audit_log", [
    { key: { createdAt: -1 } },
  ]],
  ["events", [
    { key: { name: 1, createdAt: -1 } },
    { key: { userId: 1, name: 1 } },
  ]],
  ["ens_cache", [
    { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
  ]],
  ["api_keys", [
    { key: { tokenHash: 1 }, unique: true },
    { key: { userId: 1, createdAt: -1 } },
  ]],
];

/** Ensures all application indexes exist; runs sequentially per collection so it uses one connection. */
export async function ensureIndexes (db: Db): Promise<void> {
  // Accounts from before email verification existed are treated as verified, so nobody is locked out.
  await db.collection("users").updateMany(
    { email: { $type: "string" }, emailVerified: { $exists: false }, emailVerifiedAt: { $exists: true } },
    [{ $set: { emailVerified: { $ne: ["$emailVerifiedAt", null] } } }],
  ).catch(() => {});

  for (const [collection, indexes] of COLLECTION_INDEXES) {
    await db.collection(collection).createIndexes(indexes);
  }
}
