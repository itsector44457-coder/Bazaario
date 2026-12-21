import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('5000').transform(Number),
  API_BASE_URL: z.string().default('http://localhost:5000'),
  APP_NAME: z.string().default('Bazaario'),
  APP_DOMAIN: z.string().default('bazaario.online'),
  APP_URL: z.string().default('http://localhost:3000'),
  APP_LOGO_URL: z.string().optional(),
  SUPPORT_EMAIL: z.string().default('connect@bazaario.online'),

  DATABASE_URL: z.string(),

  REDIS_URL: z.string().default('redis://localhost:6379'),
  REDIS_PASSWORD: z.string().optional(),

  JWT_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES: z.string().default('15m'),
  JWT_REFRESH_EXPIRES: z.string().default('30d'),

  GOOGLE_CLIENT_ID: z.string().optional(),

  MSG91_AUTH_KEY: z.string().optional(),
  MSG91_SENDER_ID: z.string().default('BAZZRO'),
  MSG91_TEMPLATE_ID: z.string().optional(),

  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),

  // PayU — seller subscription payments
  PAYU_MERCHANT_KEY: z.string().optional(),
  PAYU_MERCHANT_SALT: z.string().optional(),
  PAYU_MODE: z.enum(['test', 'prod']).default('test'),
  PAYU_WEBHOOK_SECRET: z.string().optional(),

  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_FOLDER: z.string().default('bazaario'),

  CORS_ORIGIN: z.string().default('http://localhost:3000'),

  // Email / SMTP (Hostinger Mail or any SMTP provider)
  SMTP_HOST: z.string().default('smtp.hostinger.com'),
  SMTP_PORT: z.string().default('465').transform(Number),
  SMTP_SECURE: z
    .string()
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true' || v === '1')),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.format());
  process.exit(1);
}

const PLACEHOLDER_VALUES = new Set([
  '',
  'xxx',
  'rzp_test_xxx',
  'your_msg91_key',
  'your_template_id',
  'xxx.apps.googleusercontent.com',
  'your_payu_merchant_key',
  'your_payu_salt',
]);

export function isConfiguredSecret(value?: string): value is string {
  return Boolean(value && !PLACEHOLDER_VALUES.has(value.trim()));
}

export const env = parsed.data;
