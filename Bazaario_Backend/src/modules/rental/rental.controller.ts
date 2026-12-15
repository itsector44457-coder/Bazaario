import { Request, Response, NextFunction } from 'express';
import * as rentalService from './rental.service';
import { success } from '../../utils/response';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const { rentals, meta } = await rentalService.listRentals(req.query); success(res, rentals, meta); } catch (err) { next(err); }
}

export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await rentalService.getRental(req.params.id)); } catch (err) { next(err); }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await rentalService.createRental(req.user!.id, req.body), undefined, 201); } catch (err) { next(err); }
}

export async function getCart(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await rentalService.getRentalCart(req.user!.id)); } catch (err) { next(err); }
}

export async function addToCart(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await rentalService.addToRentalCart(req.user!.id, req.body)); } catch (err) { next(err); }
}

export async function removeCartItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await rentalService.removeRentalCartItem(req.user!.id, req.params.id);
    success(res, { deleted: true });
  } catch (err) { next(err); }
}

export async function listOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await rentalService.getRentalOrders(req.user!.id)); } catch (err) { next(err); }
}

export async function placeOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await rentalService.placeRentalOrder(req.user!.id, req.body ?? {}), undefined, 201); } catch (err) { next(err); }
}
