import { Request, Response, NextFunction } from 'express';
import * as adminService from './admin.service';
import * as categoriesService from '../categories/categories.service';
import { success } from '../../utils/response';

export async function getDashboard(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.getDashboard()); } catch (err) { next(err); }
}

export async function getShops(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const { shops, meta } = await adminService.getAllShops(req.query); success(res, shops, meta); } catch (err) { next(err); }
}

export async function getShopDetail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.getShopDetail(req.params.id)); } catch (err) { next(err); }
}

export async function createShop(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await adminService.createShopByAdmin(req.user!.id, req.body), undefined, 201);
  } catch (err) { next(err); }
}

export async function createShopProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await adminService.createProductForShopByAdmin(req.params.id, req.body), undefined, 201);
  } catch (err) { next(err); }
}

export async function updateShopDocumentStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const doc = await adminService.updateShopDocumentStatus(
      req.params.id,
      req.params.docId,
      String(req.body.status ?? '')
    );
    success(res, doc);
  } catch (err) { next(err); }
}

export async function approveShop(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { await adminService.approveShop(req.params.id); success(res, { approved: true }); } catch (err) { next(err); }
}

export async function rejectShop(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { await adminService.rejectShop(req.params.id); success(res, { rejected: true }); } catch (err) { next(err); }
}

export async function suspendShop(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { await adminService.suspendShop(req.params.id); success(res, { suspended: true }); } catch (err) { next(err); }
}

export async function getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const { users, meta } = await adminService.getAllUsers(req.query); success(res, users, meta); } catch (err) { next(err); }
}

export async function getUserDetail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.getUserDetail(req.params.id)); } catch (err) { next(err); }
}

export async function banUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.toggleBanUser(req.params.id)); } catch (err) { next(err); }
}

export async function deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.deleteUser(req.params.id)); } catch (err) { next(err); }
}

export async function getFlaggedProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const { products, meta } = await adminService.getFlaggedProducts(req.query); success(res, products, meta); } catch (err) { next(err); }
}

export async function moderateProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await adminService.moderateProduct(req.params.id, req.body.action as 'approve' | 'remove' | 'flag');
    success(res, { moderated: true });
  } catch (err) { next(err); }
}

export async function getOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const { orders, meta } = await adminService.getAllOrders(req.query); success(res, orders, meta); } catch (err) { next(err); }
}

export async function updateOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.updateOrderStatus(req.params.id, req.body?.status)); } catch (err) { next(err); }
}

export async function getCategories(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await categoriesService.listAdminCategories()); } catch (err) { next(err); }
}

export async function createCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await categoriesService.createCategory(req.body), undefined, 201); } catch (err) { next(err); }
}

export async function updateCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await categoriesService.updateCategory(req.params.id, req.body)); } catch (err) { next(err); }
}

export async function deleteCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await categoriesService.deleteCategory(req.params.id)); } catch (err) { next(err); }
}

export async function getCommission(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.getCommission()); } catch (err) { next(err); }
}

export async function updateCommission(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { await adminService.updateCommission(req.body.shop_id as string, Number(req.body.rate)); success(res, { updated: true }); } catch (err) { next(err); }
}

export async function getPayouts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const { payouts, meta } = await adminService.getPayouts(req.query); success(res, payouts, meta); } catch (err) { next(err); }
}

export async function processPayouts(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.processPayouts()); } catch (err) { next(err); }
}
