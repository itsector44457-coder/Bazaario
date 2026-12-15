import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import { buildPoolConfig } from '../src/config/db';

dotenv.config();

const db = new Pool(buildPoolConfig(process.env.DATABASE_URL ?? ''));

async function provisionAdmin(): Promise<void> {
  const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim();
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error('Set BOOTSTRAP_ADMIN_NAME, BOOTSTRAP_ADMIN_EMAIL, and BOOTSTRAP_ADMIN_PASSWORD before provisioning.');
  }
  if (Buffer.byteLength(password, 'utf8') < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('Bootstrap admin password must be between 12 and 72 UTF-8 bytes.');
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('bazaario_admin_bootstrap'))`);
    const admins = await client.query(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`);
    if (admins.rowCount) throw new Error('An admin account already exists; bootstrap is only allowed once.');

    const existing = await client.query('SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1', [email]);
    if (existing.rowCount) throw new Error('This email is already registered; use a different admin email.');

    const passwordHash = await bcrypt.hash(password, 12);
    await client.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'admin')`,
      [name, email, passwordHash]
    );
    await client.query('COMMIT');
    console.log(`Administrator account provisioned for ${email}.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await db.end();
  }
}

provisionAdmin().catch((error: unknown) => {
  console.error('Admin provisioning failed:', error);
  process.exitCode = 1;
});
