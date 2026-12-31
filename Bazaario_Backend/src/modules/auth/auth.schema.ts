import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email().optional(),
  phone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits').optional(),
  password: z.string().min(8),
  role: z.enum(['shopper', 'seller']).default('shopper'),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits').optional(),
}).refine((d) => d.email || d.phone, { message: 'Either email or phone is required' });

export const emailOtpSendSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  purpose: z.enum(['signup', 'login']),
  role: z.enum(['shopper', 'seller']).default('shopper'),
  name: z.string().trim().min(1).max(100).optional(),
  phone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits').optional(),
});

export const emailOtpVerifySchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  otp: z.string().regex(/^\d{6}$/, 'OTP must be 6 digits'),
  role: z.enum(['shopper', 'seller']).default('shopper'),
});

export const loginSchema = z.object({
  identifier: z.string().min(1), // email or phone
  password: z.string().min(1),
  role: z.enum(['shopper', 'seller', 'admin']),
});

export const otpSendSchema = z.object({
  phone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits'),
});

export const otpVerifySchema = z.object({
  phone: z.string().regex(/^\d{10}$/),
  otp: z.string().length(6),
  role: z.enum(['shopper', 'seller', 'admin']).default('shopper'),
});

export const googleLoginSchema = z.object({
  idToken: z.string().min(1),
  role: z.enum(['shopper', 'seller']).default('shopper'),
});

const applicationTimeSchema = z.string()
  .regex(/^\d{2}:\d{2}$/)
  .refine((value) => {
    const [hours, minutes] = value.split(':').map(Number);
    return hours <= 23 && minutes <= 59;
  });

const cloudinaryImageUrlSchema = z.string().url().refine((value) => {
  const url = new URL(value);
  return url.protocol === 'https:' && url.hostname === 'res.cloudinary.com';
}, 'Document URL must be a secure Cloudinary image URL');

export const googleSellerDocumentUploadSchema = z.object({
  idToken: z.string().min(1),
  doc_type: z.enum(['shop_front', 'pan_card', 'aadhaar_card', 'bank_proof']),
});

export const googleSellerRegistrationSchema = z.object({
  idToken: z.string().min(1),
  ownerPhone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits'),
  termsAccepted: z.literal(true),
  documents: z.object({
    shop_front: cloudinaryImageUrlSchema.optional(),
    pan_card: cloudinaryImageUrlSchema.optional(),
    aadhaar_card: cloudinaryImageUrlSchema.optional(),
    bank_proof: cloudinaryImageUrlSchema.optional(),
  }).optional(),
  document_public_ids: z.object({
    shop_front: z.string().min(1).optional(),
    pan_card: z.string().min(1).optional(),
    aadhaar_card: z.string().min(1).optional(),
    bank_proof: z.string().min(1).optional(),
  }).optional(),
  shop: z.object({
    name: z.string().trim().min(2).max(255),
    category: z.string().trim().min(1).max(100),
    phone: z.string().regex(/^\d{10}$/, 'Shop phone must be 10 digits'),
    address: z.string().trim().min(5).max(2000),
    city: z.string().trim().min(2).max(100),
    pincode: z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    open_time: applicationTimeSchema,
    close_time: applicationTimeSchema,
    has_delivery: z.boolean(),
    has_pickup: z.boolean(),
    pan_number: z.string().regex(/^[A-Z]{5}\d{4}[A-Z]$/, 'PAN number is invalid'),
    aadhaar_number: z.string().regex(/^\d{12}$/, 'Aadhaar number must be 12 digits'),
    gstin: z.string()
      .regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'GSTIN is invalid')
      .optional(),
    bank_account: z.string().regex(/^\d{6,30}$/, 'Bank account number is invalid'),
    ifsc_code: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'IFSC code is invalid'),
  }).refine((shop) => shop.has_delivery || shop.has_pickup, {
    message: 'Select at least one fulfillment option',
  }),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
});

export const setPasswordSchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type GoogleSellerDocumentType = z.infer<typeof googleSellerDocumentUploadSchema>['doc_type'];
