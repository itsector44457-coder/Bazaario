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

export async function payuCallback(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await subscriptionsService.verifyPayUCallback(req.body as Record<string, string>);
    // PayU expects a redirect or plain response; we redirect based on status
    const frontendBase = process.env.CORS_ORIGIN?.split(',')[0]?.trim() ?? 'http://localhost:3000';
    const redirectUrl = result.success
      ? `${frontendBase}/seller-registration?payment=success&txnid=${result.txnid}`
      : `${frontendBase}/seller-registration?payment=failed&txnid=${result.txnid}`;
    res.redirect(302, redirectUrl);
  } catch (err) { next(err); }
}

export async function payuWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await subscriptionsService.handlePayUWebhook(req.body as Record<string, string>);
    success(res, result);
  } catch (err) { next(err); }
}

export async function getStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const sellerId = req.user!.id;
    success(res, await subscriptionsService.getSubscriptionStatus(sellerId));
  } catch (err) { next(err); }
}
