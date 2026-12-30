import { Request, Response, NextFunction } from 'express';
import * as sellerService from './seller.service';
import { success } from '../../utils/response';

export async function getDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await sellerService.getDashboard(req.user!.id)); } catch (err) { next(err); }
}

export async function getProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await sellerService.getSellerProducts(req.user!.id, req.query);
    res.json({ success: true, data: { products: result.products, counts: result.counts }, meta: result.meta });
  } catch (err) { next(err); }
}

export async function bulkUpdateStock(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { product_ids, stock_count } = req.body as { product_ids: string[]; stock_count: number };
    success(res, await sellerService.bulkUpdateStock(req.user!.id, product_ids, stock_count));
  } catch (err) { next(err); }
}

export async function getOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { orders, meta } = await sellerService.getSellerOrders(req.user!.id, req.query);
    success(res, orders, meta);
  } catch (err) { next(err); }
}

export async function updateOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await sellerService.updateOrderStatus(req.params.id, req.user!.id, req.body.status as string));
  } catch (err) { next(err); }
}

export async function getEarnings(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await sellerService.getEarnings(req.user!.id)); } catch (err) { next(err); }
}

export async function requestPayout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await sellerService.requestPayout(req.user!.id)); } catch (err) { next(err); }
}

export async function getSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await sellerService.getSettings(req.user!.id)); } catch (err) { next(err); }
}

export async function updateSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await sellerService.updateSettings(req.user!.id, req.body)); } catch (err) { next(err); }
}

export async function getVerificationDocuments(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await sellerService.getVerificationDocuments(req.user!.id)); } catch (err) { next(err); }
}

export async function uploadVerification(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(
      res,
      await sellerService.uploadVerification(req.user!.id, req.body.doc_type as string, req.file)
    );
  } catch (err) { next(err); }
}

export async function getCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await sellerService.getSellerCategories(req.user!.id)); } catch (err) { next(err); }
}

export async function createSubcategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await sellerService.createSubcategory(req.user!.id, req.body), undefined, 201); } catch (err) { next(err); }
}

export async function deleteSubcategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await sellerService.deleteSubcategory(req.user!.id, req.params.id)); } catch (err) { next(err); }
}
