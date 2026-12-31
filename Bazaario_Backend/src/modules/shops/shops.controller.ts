import { Request, Response, NextFunction } from 'express';
import * as shopsService from './shops.service';
import { success } from '../../utils/response';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const { shops, meta } = await shopsService.listShops(req.query); success(res, shops, meta); } catch (err) { next(err); }
}
export async function states(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await shopsService.listShopStates()); } catch (err) { next(err); }
}
export async function stateCities(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await shopsService.listStateCities(req.params.state)); } catch (err) { next(err); }
}
export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await shopsService.getShop(req.params.id)); } catch (err) { next(err); }
}
export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await shopsService.createShop(req.user!.id, req.body), undefined, 201); } catch (err) { next(err); }
}
export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await shopsService.updateShop(req.params.id, req.user!.id, req.body)); } catch (err) { next(err); }
}
export async function getProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const { products, meta } = await shopsService.getShopProducts(req.params.id, req.query); success(res, products, meta); } catch (err) { next(err); }
}
export async function getReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const { reviews, meta } = await shopsService.getShopReviews(req.params.id, req.query); success(res, reviews, meta); } catch (err) { next(err); }
}
