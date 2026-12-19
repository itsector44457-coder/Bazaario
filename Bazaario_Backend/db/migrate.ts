import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import dotenv from 'dotenv';
import { buildPoolConfig } from '../src/config/db';

dotenv.config();

// Neon best practice: run DDL migrations over the direct (unpooled) connection when available
const db = new Pool(buildPoolConfig(process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || ''));

async function migrate(direction: 'up' | 'down'): Promise<void> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id         SERIAL PRIMARY KEY,
      filename   VARCHAR(255) NOT NULL UNIQUE,
      run_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  const migrationsDir = path.join(__dirname, 'migrations');
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  if (direction === 'up') {
    for (const file of files) {
      const { rowCount } = await db.query(
        'SELECT 1 FROM _migrations WHERE filename = $1',
        [file]
      );
      if (rowCount && rowCount > 0) {
        console.log(`  ⏭  Skipping ${file} (already run)`);
        continue;
      }
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await db.query(sql);
      await db.query('INSERT INTO _migrations (filename) VALUES ($1)', [file]);
      console.log(`  ✅ ${file}`);
    }
    console.log('\nAll migrations applied.');
  } else {
    // down: rollback the last run migration
    const last = await db.query(
      'SELECT filename FROM _migrations ORDER BY id DESC LIMIT 1'
    );
    if (!last.rowCount) {
      console.log('Nothing to roll back.');
      return;
    }
    const filename = last.rows[0].filename as string;
    console.log(`  ⏪ Rolling back ${filename} is not auto-supported. Remove manually.`);
    await db.query('DELETE FROM _migrations WHERE filename = $1', [filename]);
  }

  await db.end();
}

const direction = process.argv[2] as 'up' | 'down' | undefined;
if (direction !== 'up' && direction !== 'down') {
  console.error('Usage: ts-node db/migrate.ts up|down');
  process.exit(1);
}

migrate(direction).catch((err: unknown) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
