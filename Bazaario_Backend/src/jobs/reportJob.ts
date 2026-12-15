import cron from 'node-cron';
import { db } from '../config/db';
import { logger } from '../config/logger';

/**
 * 1st of every month at 6:00 AM: Log platform stats for admin report.
 */
export function startReportJob(): void {
  cron.schedule('0 6 1 * *', async () => {
    logger.info('[reportJob] Generating monthly platform report...');
    try {
      const [gmv, orders, shops, users] = await Promise.all([
        db.query(`SELECT COALESCE(SUM(total),0) as gmv FROM orders
                  WHERE payment_status = 'paid'
                    AND created_at >= DATE_TRUNC('month', NOW() - INTERVAL '1 month')
                    AND created_at < DATE_TRUNC('month', NOW())`),
        db.query(`SELECT COUNT(*) FROM orders
                  WHERE created_at >= DATE_TRUNC('month', NOW() - INTERVAL '1 month')`),
        db.query(`SELECT COUNT(*) FROM shops WHERE status = 'approved'`),
        db.query(`SELECT COUNT(*) FROM users WHERE role = 'shopper'`),
      ]);

      logger.info('[reportJob] Monthly Report', {
        month: new Date().toLocaleString('default', { month: 'long', year: 'numeric' }),
        gmv: gmv.rows[0].gmv,
        orders: orders.rows[0].count,
        active_shops: shops.rows[0].count,
        total_shoppers: users.rows[0].count,
      });
    } catch (err) {
      logger.error('[reportJob] Error', { error: (err as Error).message });
    }
  });

  logger.info('✅ reportJob started (1st of month at 6:00 AM)');
}
