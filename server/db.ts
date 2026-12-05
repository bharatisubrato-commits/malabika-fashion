import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'ikka_fashion.db');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initSchema(): void {
  const schemaPath = path.resolve(process.cwd(), 'db', 'schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(schemaSql);

  const reviewCols = db.prepare('PRAGMA table_info(reviews)').all() as Array<{ name: string }>;
  if (!reviewCols.some((c) => c.name === 'image_url')) {
    db.exec("ALTER TABLE reviews ADD COLUMN image_url TEXT DEFAULT ''");
  }
}
