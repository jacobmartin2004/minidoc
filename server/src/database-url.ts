import path from "node:path";

const defaultUrl = "file:./prisma/dev.db";

export function resolveDatabaseFilePath(baseDir: string) {
  const databaseUrl = process.env.DATABASE_URL ?? defaultUrl;

  if (!databaseUrl.startsWith("file:")) {
    throw new Error("Only file-based SQLite URLs are supported");
  }

  const rawPath = databaseUrl.slice("file:".length);

  if (path.isAbsolute(rawPath)) {
    return rawPath;
  }

  return path.resolve(baseDir, rawPath);
}

export function resolveDatabaseUrl(baseDir: string) {
  return `file:${resolveDatabaseFilePath(baseDir)}`;
}
