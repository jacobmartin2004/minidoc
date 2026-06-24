import "dotenv/config";
import path from "node:path";

import { PrismaPg } from "@prisma/adapter-pg";
import Database from "better-sqlite3";

import { PrismaClient } from "../generated/prisma/client.js";

type SQLiteUser = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

type SQLiteDocument = {
  id: string;
  title: string;
  content: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
};

type SQLiteShare = {
  id: string;
  documentId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
};

const sqlitePath = path.resolve(import.meta.dirname, "dev.db");
const sqlite = new Database(sqlitePath, { readonly: true });

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" });
const prisma = new PrismaClient({ adapter });

async function main() {
  const users = sqlite.prepare("SELECT * FROM User").all() as SQLiteUser[];
  const documents = sqlite.prepare("SELECT * FROM Document").all() as SQLiteDocument[];
  const shares = sqlite.prepare("SELECT * FROM DocumentShare").all() as SQLiteShare[];
  const sqliteUserById = new Map(users.map((user) => [user.id, user]));
  const postgresUserIdByLegacyId = new Map<string, string>();

  for (const user of users) {
    const savedUser = await prisma.user.upsert({
      where: { email: user.email },
      update: {
        name: user.name,
      },
      create: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: new Date(user.createdAt),
        updatedAt: new Date(user.updatedAt),
      },
    });

    postgresUserIdByLegacyId.set(user.id, savedUser.id);
  }

  for (const document of documents) {
    const ownerId = postgresUserIdByLegacyId.get(document.ownerId);

    if (!ownerId) {
      const owner = sqliteUserById.get(document.ownerId);
      throw new Error(`Could not map document owner ${owner?.email ?? document.ownerId} into PostgreSQL`);
    }

    await prisma.document.upsert({
      where: { id: document.id },
      update: {
        title: document.title,
        content: document.content,
        ownerId,
      },
      create: {
        id: document.id,
        title: document.title,
        content: document.content,
        ownerId,
        createdAt: new Date(document.createdAt),
        updatedAt: new Date(document.updatedAt),
      },
    });
  }

  for (const share of shares) {
    const userId = postgresUserIdByLegacyId.get(share.userId);

    if (!userId) {
      const sharedUser = sqliteUserById.get(share.userId);
      throw new Error(`Could not map shared user ${sharedUser?.email ?? share.userId} into PostgreSQL`);
    }

    await prisma.documentShare.upsert({
      where: {
        documentId_userId: {
          documentId: share.documentId,
          userId,
        },
      },
      update: {},
      create: {
        id: share.id,
        documentId: share.documentId,
        userId,
        createdAt: new Date(share.createdAt),
        updatedAt: new Date(share.updatedAt),
      },
    });
  }

  console.log(
    `Imported ${users.length} users, ${documents.length} documents, and ${shares.length} shares from SQLite.`,
  );
}

main()
  .then(async () => {
    sqlite.close();
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    sqlite.close();
    await prisma.$disconnect();
    process.exit(1);
  });
