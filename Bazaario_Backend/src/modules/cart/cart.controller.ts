import { Request, Response, NextFunction } from 'express';
import * as cartService from './cart.service';
import { success } from '../../utils/response';

export async function getCart(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await cartService.getCart(req.user!.id)); } catch (err) { next(err); }
}

export async function addItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(
      res,
      await cartService.addItem(req.user!.id, req.body.product_id as string, Number(req.body.quantity) || 1),
      undefined,
      201
    );
  } catch (err) { next(err); }
}

export async function updateItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await cartService.updateItem(req.user!.id, req.params.productId, Number(req.body.quantity)));
  } catch (err) { next(err); }
}

export async function removeItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await cartService.removeItem(req.user!.id, req.params.productId);
    success(res, { deleted: true });
  } catch (err) { next(err); }
}

export async function clearCart(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await cartService.clearCart(req.user!.id);
    success(res, { cleared: true });
  } catch (err) { next(err); }
}

export async function validateCoupon(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const code = String(req.body.code ?? '');
    const subtotal = Number(req.body.subtotal ?? 0);
    success(res, await cartService.validateCoupon(code, subtotal));
  } catch (err) { next(err); }
}
