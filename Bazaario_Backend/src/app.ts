import express, { Application } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';

import { env } from './config/env';
import { logger } from './config/logger';
import { AppError, errorHandler } from './middleware/errorHandler';
import { apiLimiter } from './middleware/rateLimiter';

// Route imports
import authRoutes from './modules/auth/auth.routes';
import usersRoutes from './modules/users/users.routes';
import shopsRoutes from './modules/shops/shops.routes';
import productsRoutes from './modules/products/products.routes';
import searchRoutes from './modules/search/search.routes';
import cartRoutes from './modules/cart/cart.routes';
import ordersRoutes from './modules/orders/orders.routes';
import paymentsRoutes from './modules/payments/payments.routes';
import messagesRoutes from './modules/messages/messages.routes';
import categoriesRoutes from './modules/categories/categories.routes';
import sellerRoutes from './modules/seller/seller.routes';
import adminRoutes from './modules/admin/admin.routes';
import rentalRoutes from './modules/rental/rental.routes';
import wishlistRoutes from './modules/wishlist/wishlist.routes';
import notificationsRoutes from './modules/notifications/notifications.routes';
import storefrontRoutes from './modules/storefront/storefront.routes';
import subscriptionRoutes from './modules/subscriptions/subscriptions.routes';

export function createApp(): Application {
  const app = express();

  // ── Security ──────────────────────────────────────────────────────────────────
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.set('trust proxy', 1);

  // ── CORS ──────────────────────────────────────────────────────────────────────
  const normalizeOrigin = (value: string) => value.trim().replace(/\/+$/, '').toLowerCase();
  const defaultAllowedOrigins = [
    'https://www.bazaario.online',
    'https://bazaario.online',
    'http://localhost:3000',
    'http://localhost:5173',
  ];
  const envAllowedOrigins = env.CORS_ORIGIN.split(',')
    .map(normalizeOrigin)
    .filter((o) => Boolean(o) && o !== '*');
  const allowedOrigins = new Set([...defaultAllowedOrigins.map(normalizeOrigin), ...envAllowedOrigins]);

  const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(normalizeOrigin(origin))) {
        callback(null, true);
      } else {
        callback(new AppError(403, 'CORS_FORBIDDEN', `CORS: origin ${origin} not allowed`));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
    optionsSuccessStatus: 204,
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  // ── Body Parsers ──────────────────────────────────────────────────────────────
  // NOTE: /api/v1/payments/webhook uses raw body — must be registered BEFORE json()
  app.use('/api/v1/payments/webhook', express.raw({ type: 'application/json' }));
  // NOTE: /api/v1/subscriptions/payu-callback uses URL-encoded body (PayU POST)
  app.use('/api/v1/subscriptions/payu-callback', express.urlencoded({ extended: false }));
  // NOTE: /api/v1/payments/payu-callback uses URL-encoded body (PayU POST)
  app.use('/api/v1/payments/payu-callback', express.urlencoded({ extended: false }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(compression());

  // ── Logging ───────────────────────────────────────────────────────────────────
  if (env.NODE_ENV !== 'test') {
    app.use(
      morgan('combined', {
        stream: { write: (msg) => logger.http(msg.trim()) },
      })
    );
  }

  // ── Health Check ──────────────────────────────────────────────────────────────
  app.get('/', (_req, res) => {
    res.json({
      success: true,
      service: 'Bazaario API',
      status: 'ok',
      health: '/health',
      env: env.NODE_ENV,
    });
  });

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', env: env.NODE_ENV, timestamp: new Date().toISOString() });
  });

  // ── Global rate limit ─────────────────────────────────────────────────────────
  app.use('/api/', apiLimiter);

  // ── Routes ────────────────────────────────────────────────────────────────────
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/shops', shopsRoutes);
  app.use('/api/v1/products', productsRoutes);
  app.use('/api/v1/search', searchRoutes);
  app.use('/api/v1/cart', cartRoutes);
  app.use('/api/v1/orders', ordersRoutes);
  app.use('/api/v1/payments', paymentsRoutes);
  app.use('/api/v1/messages', messagesRoutes);
  app.use('/api/v1/categories', categoriesRoutes);
  app.use('/api/v1/seller', sellerRoutes);
  app.use('/api/v1/admin', adminRoutes);
  app.use('/api/v1/rental', rentalRoutes);
  app.use('/api/v1/wishlist', wishlistRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/storefront', storefrontRoutes);
  app.use('/api/v1/subscriptions', subscriptionRoutes);

  // ── 404 Handler ───────────────────────────────────────────────────────────────
  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Route not found' },
    });
  });

  // ── Central Error Handler ─────────────────────────────────────────────────────
  app.use(errorHandler);

  return app;
}
