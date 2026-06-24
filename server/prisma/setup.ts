import fs from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";

import { resolveDatabaseFilePath } from "../src/database-url.js";

function ensureDirectory(filePath: string) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function getMigrationDirectories(root: string) {
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function main() {
  const projectRoot = path.resolve(import.meta.dirname, "..");
  const databasePath = resolveDatabaseFilePath(projectRoot);
  const migrationsRoot = path.resolve(projectRoot, "prisma/migrations");

  ensureDirectory(databasePath);

  const db = new Database(databasePath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS _minidoc_migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  const applied = new Set(
    db
      .prepare("SELECT name FROM _minidoc_migrations")
      .all()
      .map((row) => (row as { name: string }).name),
  );

  for (const directory of getMigrationDirectories(migrationsRoot)) {
    if (applied.has(directory)) {
      continue;
    }

    const migrationPath = path.join(migrationsRoot, directory, "migration.sql");
    const sql = fs.readFileSync(migrationPath, "utf8");

    db.exec("BEGIN");

    try {
      db.exec(sql);
      db.prepare("INSERT INTO _minidoc_migrations (name) VALUES (?)").run(directory);
      db.exec("COMMIT");
      console.log(`Applied migration ${directory}`);
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  db.close();
}

main();
