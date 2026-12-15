import { Request, Response, NextFunction } from 'express';
import * as paymentsService from './payments.service';
import { success } from '../../utils/response';

export async function createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await paymentsService.createRazorpayOrder(req.body.order_id as string, req.user!.id));
  } catch (err) { next(err); }
}

export async function verify(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await paymentsService.verifyPayment(req.body)); } catch (err) { next(err); }
}

export async function confirmDemo(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await paymentsService.confirmDemoPayment(req.body.order_id as string, req.user!.id));
  } catch (err) { next(err); }
}

export async function webhook(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await paymentsService.handleWebhook(
      req.body as Buffer,
      req.headers['x-razorpay-signature'] as string
    );
    res.json({ received: true });
  } catch (err) { next(err); }
}
