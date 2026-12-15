import cron from 'node-cron';
import { db } from '../config/db';
import { logger } from '../config/logger';

/**
 * Every 5 minutes: cancel orders that were placed but not paid within 30 minutes.
 */
export function startOrderTimeoutJob(): void {
  cron.schedule('*/5 * * * *', async () => {
    try {
      const result = await db.query(
        `UPDATE orders
         SET status = 'cancelled', payment_status = 'failed'
         WHERE status = 'placed'
           AND payment_status = 'pending'
           AND created_at < NOW() - INTERVAL '30 minutes'
         RETURNING id`
      );
      if (result.rowCount && result.rowCount > 0) {
        logger.info(`[orderTimeoutJob] Cancelled ${result.rowCount} stale orders`);
      }
    } catch (err) {
      logger.error('[orderTimeoutJob] Error', { error: (err as Error).message });
    }
  });

  logger.info('✅ orderTimeoutJob started (every 5 min)');
}
