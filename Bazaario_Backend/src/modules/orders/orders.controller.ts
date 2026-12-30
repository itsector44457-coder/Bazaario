import { Request, Response, NextFunction } from 'express';
import * as ordersService from './orders.service';
import { success } from '../../utils/response';

export async function place(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await ordersService.placeOrder(req.user!.id, req.body), undefined, 201); } catch (err) { next(err); }
}
export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const { orders, meta } = await ordersService.getMyOrders(req.user!.id, req.query); success(res, orders, meta); } catch (err) { next(err); }
}
export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await ordersService.getOrder(req.params.id, req.user!.id, req.user!.role)); } catch (err) { next(err); }
}
export async function cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await ordersService.cancelOrder(req.params.id, req.user!.id)); } catch (err) { next(err); }
}
export async function track(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await ordersService.trackOrder(req.params.id, req.user!.id)); } catch (err) { next(err); }
}
