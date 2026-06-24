import path from "node:path";

import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

import { PrismaClient } from "../generated/prisma/client.js";
import { resolveDatabaseUrl } from "./database-url.js";

const adapter = new PrismaBetterSqlite3({
  url: resolveDatabaseUrl(path.resolve(import.meta.dirname, "..")),
});

export const prisma = new PrismaClient({ adapter });
