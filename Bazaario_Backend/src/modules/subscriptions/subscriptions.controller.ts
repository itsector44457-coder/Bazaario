import { Request, Response, NextFunction } from 'express';
import * as subscriptionsService from './subscriptions.service';
import { success } from '../../utils/response';

export async function getActivePlan(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await subscriptionsService.getActivePlan()); } catch (err) { next(err); }
}

export async function createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const sellerId = req.user!.id;
    const shopId = req.body.shop_id as string | undefined;
    success(res, await subscriptionsService.createSubscriptionOrder(sellerId, shopId));
  } catch (err) { next(err); }
}

export async function verifyPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await subscriptionsService.verifySubscriptionPayment(
      req.body as {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }
    );
    success(res, result);
  } catch (err) { next(err); }
}

export async function razorpayWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await subscriptionsService.handleRazorpayWebhook(
      req.body as Buffer,
      req.headers['x-razorpay-signature'] as string
    );
    res.json({ received: true });
  } catch (err) { next(err); }
}

export async function getStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const sellerId = req.user!.id;
    success(res, await subscriptionsService.getSubscriptionStatus(sellerId));
  } catch (err) { next(err); }
}
