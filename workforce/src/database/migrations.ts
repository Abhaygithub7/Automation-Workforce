import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const MIGRATIONS_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../migrations',
);

const migrationCache = new Map<string, string>();

export function getMigrationSQL(name: string): string {
  if (migrationCache.has(name)) {
    return migrationCache.get(name)!;
  }
  const filePath = resolve(MIGRATIONS_DIR, `${name}.sql`);
  const sql = readFileSync(filePath, 'utf-8');
  migrationCache.set(name, sql);
  return sql;
}
