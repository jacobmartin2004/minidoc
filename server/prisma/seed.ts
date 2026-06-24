import path from "node:path";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "../generated/prisma/client.js";
import { resolveDatabaseUrl } from "../src/database-url.js";

const adapter = new PrismaBetterSqlite3({
  url: resolveDatabaseUrl(path.resolve(import.meta.dirname, "..")),
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const users = [
    { email: "jacob@test.com", name: "Jacob" },
    { email: "john@test.com", name: "John" },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: { name: user.name },
      create: user,
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
