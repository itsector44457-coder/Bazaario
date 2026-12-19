import { Pool, PoolConfig, types } from 'pg';
import { env } from './env';
import { logger } from './logger';

// Parse PostgreSQL NUMERIC/DECIMAL (OID 1700) as JS numbers
types.setTypeParser(1700, (val) => (val === null ? 0 : parseFloat(val)));

export function buildPoolConfig(connectionString: string): PoolConfig {
  const isLocal =
    connectionString.includes('localhost') ||
    connectionString.includes('127.0.0.1');
  const isPooled = connectionString.includes('-pooler.');
  const sslDisabled = connectionString.includes('sslmode=disable');

  // Strip sslmode from URL when passing explicit ssl config so pg-connection-string
  // doesn't emit deprecation warnings or enforce strict verify-full on self-signed chains.
  let sanitizedUrl = connectionString;
  let useSsl = !isLocal && !sslDisabled;
  if (connectionString.includes('sslmode=require') || connectionString.includes('ssl=true')) {
    useSsl = !sslDisabled;
  }

  if (useSsl && sanitizedUrl.includes('sslmode=')) {
    try {
      const url = new URL(sanitizedUrl);
      url.searchParams.delete('sslmode');
      sanitizedUrl = url.toString();
    } catch {
      // keep raw string if URL parsing fails
    }
  }

  return {
    connectionString: sanitizedUrl,
    // Keep client-side pool small when paired with Neon PgBouncer (-pooler) or Vercel serverless
    max: process.env.VERCEL ? 2 : isPooled ? 5 : 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

export const db = new Pool(buildPoolConfig(env.DATABASE_URL));

db.on('connect', () => {
  logger.info('PostgreSQL client connected');
});

db.on('error', (err) => {
  logger.error('PostgreSQL pool error', { error: err.message });
});

export async function checkDbConnection(): Promise<void> {
  const client = await db.connect();
  await client.query('SELECT 1');
  client.release();
  logger.info('✅ Database connection verified');
}
