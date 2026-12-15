import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().optional(),
  phone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits').optional(),
  password: z.string().min(8),
  role: z.enum(['shopper', 'seller']).default('shopper'),
}).refine((d) => d.email || d.phone, { message: 'Either email or phone is required' });

export const loginSchema = z.object({
  identifier: z.string().min(1), // email or phone
  password: z.string().min(1),
  role: z.enum(['shopper', 'seller', 'admin']).optional(),
});

export const otpSendSchema = z.object({
  phone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits'),
});

export const otpVerifySchema = z.object({
  phone: z.string().regex(/^\d{10}$/),
  otp: z.string().length(6),
  role: z.enum(['shopper', 'seller', 'admin']).optional(),
});

export const googleLoginSchema = z.object({
  idToken: z.string().min(1),
  role: z.enum(['shopper', 'seller']).default('shopper'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
