import { z } from 'zod';

/**
 * Server-side validation for order placement. Prices/totals are always
 * recomputed in the service from database rows — nothing monetary is trusted
 * from the client. This schema bounds quantities, caps the address snapshot
 * size, and carries the optional idempotency key that makes retries safe.
 */
export const placeOrderSchema = z.object({
  payment_method: z.enum(['cod', 'razorpay', 'upi', 'card']).default('cod'),
  coupon_code: z.string().trim().max(64).optional(),
  idempotency_key: z.string().trim().min(8).max(64).optional(),
  items: z
    .array(
      z.object({
        product_id: z.string().uuid(),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .max(50)
    .optional(),
  address_snapshot: z
    .record(z.unknown())
    .refine((v) => JSON.stringify(v).length <= 16384, {
      message: 'Address snapshot is too large',
    })
    .optional()
    .default({}),
});

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
