import { Request, Response, NextFunction } from 'express';
import * as wishlistService from './wishlist.service';
import { success } from '../../utils/response';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await wishlistService.getWishlist(req.user!.id)); } catch (err) { next(err); }
}

export async function toggle(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await wishlistService.toggleWishlist(req.user!.id, req.params.productId)); } catch (err) { next(err); }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await wishlistService.removeWishlist(req.user!.id, req.params.productId);
    success(res, { removed: true });
  } catch (err) { next(err); }
}
