import http from 'http';
import { createApp } from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { checkDbConnection } from './config/db';
import { verifyEmailTransport } from './services/email.service';
import { initSocket } from './socket/index';
import { startOrderTimeoutJob } from './jobs/orderTimeoutJob';
import { startPayoutJob } from './jobs/payoutJob';
import { startReportJob } from './jobs/reportJob';

async function bootstrap(): Promise<void> {
  // Verify DB
  await checkDbConnection();

  // Verify SMTP (non-blocking warning if offline)
  void verifyEmailTransport();

  const app = createApp();
  const httpServer = http.createServer(app);

  // Socket.io
  initSocket(httpServer);

  // Cron jobs
  startOrderTimeoutJob();
  startPayoutJob();
  startReportJob();

  httpServer.listen(env.PORT, () => {
    logger.info(`🚀 Bazaario API running on port ${env.PORT} [${env.NODE_ENV}]`);
  });

  // Graceful shutdown
  const shutdown = (signal: string) => {
    logger.info(`${signal} received — shutting down gracefully`);
    httpServer.close(() => {
      logger.info('HTTP server closed');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled rejection', { reason });
  });
}

bootstrap().catch((err: unknown) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
