import cron from 'node-cron';
import { db } from '../config/db';
import { logger } from '../config/logger';

/**
 * Daily at 2:00 AM: Aggregate earned-but-unpaid revenue per shop, insert payout rows.
 */
export function startPayoutJob(): void {
  cron.schedule('0 2 * * *', async () => {
    logger.info('[payoutJob] Starting daily payout aggregation...');
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      // Aggregate revenue per shop for delivered+paid orders not yet in payouts
      const result = await client.query(
        `SELECT
           oi.shop_id,
           SUM(oi.price * oi.quantity) as revenue,
           s.commission_rate,
           SUM(oi.price * oi.quantity * s.commission_rate / 100) as commission,
           SUM(oi.price * oi.quantity * (1 - s.commission_rate / 100)) as net
         FROM order_items oi
         JOIN orders o ON o.id = oi.order_id
         JOIN shops s ON s.id = oi.shop_id
         WHERE o.status = 'delivered'
           AND o.payment_status = 'paid'
           AND o.id NOT IN (SELECT DISTINCT order_id FROM payout_order_map)
         GROUP BY oi.shop_id, s.commission_rate`
      );

      for (const row of result.rows as {
        shop_id: string; revenue: number; commission: number; net: number;
      }[]) {
        await client.query(
          `INSERT INTO payouts (shop_id, amount, commission, net, status)
           VALUES ($1, $2, $3, $4, 'pending')`,
          [row.shop_id, row.revenue, row.commission, row.net]
        );
      }

      await client.query('COMMIT');
      logger.info(`[payoutJob] Created ${result.rowCount ?? 0} payout entries`);
    } catch (err) {
      await client.query('ROLLBACK');
      logger.error('[payoutJob] Error', { error: (err as Error).message });
    } finally {
      client.release();
    }
  });

  logger.info('✅ payoutJob started (daily at 2:00 AM)');
}
