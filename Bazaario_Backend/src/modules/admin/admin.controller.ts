import { Request, Response, NextFunction } from 'express';
import * as adminService from './admin.service';
import * as adminEmailService from './adminEmail.service';
import * as demoCatalogService from './demoCatalog.service';
import { AppError } from '../../middleware/errorHandler';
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

export async function requestShopDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(
      res,
      await adminService.requestShopDocument(
        req.params.id,
        String(req.body?.doc_type ?? ''),
        typeof req.body?.message === 'string' && req.body.message.trim()
          ? req.body.message.trim().slice(0, 500)
          : undefined
      )
    );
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

export async function updateShopLocation(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.updateShopLocation(req.params.id, req.body)); } catch (err) { next(err); }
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

export async function convertUserToSeller(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.convertUserToSeller(req.params.id)); } catch (err) { next(err); }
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

export async function getPayments(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await adminService.getPayments(req.query);
    success(res, { payments: result.payments, summary: result.summary }, result.meta);
  } catch (err) { next(err); }
}

export async function getPaymentDetail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.getPaymentDetail(req.params.paymentId)); } catch (err) { next(err); }
}

export async function processPayouts(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminService.processPayouts()); } catch (err) { next(err); }
}

// ─── Super Admin Email Center ─────────────────────────────────────────────────

export async function listEmailTemplates(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, adminEmailService.listTemplates()); } catch (err) { next(err); }
}

export async function getEmailSettings(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminEmailService.getEmailSettingsForAdmin()); } catch (err) { next(err); }
}

export async function saveEmailSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminEmailService.saveEmailSettings(req.user!.id, req.body ?? {})); } catch (err) { next(err); }
}

export async function testEmailConnection(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await adminEmailService.testEmailConnection(req.body ?? {})); } catch (err) { next(err); }
}

export async function sendTestEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.body?.email) throw new AppError(400, 'EMAIL_REQUIRED', 'Test email ID bharo jiss par test bhejna hai.');
    success(res, await adminEmailService.sendTestEmail(req.user!.id, String(req.body.email)));
  } catch (err) { next(err); }
}

export async function previewEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.body?.template_id) throw new AppError(400, 'TEMPLATE_REQUIRED', 'Pehle ek template chuno.');
    success(res, await adminEmailService.previewEmail(req.body));
  } catch (err) { next(err); }
}

export async function sendShopEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.body?.shop_id) throw new AppError(400, 'SHOP_REQUIRED', 'Pehle ek shop chuno jisko email bhejna hai.');
    if (!req.body?.template_id) throw new AppError(400, 'TEMPLATE_REQUIRED', 'Pehle ek template chuno.');
    success(res, await adminEmailService.sendEmailToShop(req.user!.id, String(req.body.shop_id), req.body));
  } catch (err) { next(err); }
}

export async function sendUserEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.body?.user_id) throw new AppError(400, 'USER_REQUIRED', 'Pehle ek user chuno.');
    if (!req.body?.template_id) throw new AppError(400, 'TEMPLATE_REQUIRED', 'Pehle ek template chuno.');
    success(res, await adminEmailService.sendEmailToUser(req.user!.id, String(req.body.user_id), req.body));
  } catch (err) { next(err); }
}

export async function sendCustomEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.body?.email) throw new AppError(400, 'EMAIL_REQUIRED', 'Email ID bharo jiss par bhejna hai.');
    const result = await adminEmailService.sendCustomEmail(
      req.user!.id,
      String(req.body.email),
      req.body.name ? String(req.body.name) : undefined,
      { template_id: 'custom_message', ...req.body }
    );
    success(res, result);
  } catch (err) { next(err); }
}

export async function broadcastEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.body?.template_id) throw new AppError(400, 'TEMPLATE_REQUIRED', 'Pehle ek template chuno.');
    success(res, await adminEmailService.broadcastEmail(req.user!.id, req.body));
  } catch (err) { next(err); }
}

export async function getEmailLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { logs, meta } = await adminEmailService.getEmailLogs(req.query as Record<string, unknown>);
    success(res, logs, meta);
  } catch (err) { next(err); }
}

export async function seedDemoCatalog(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await demoCatalogService.seedDemoCatalog()); } catch (err) { next(err); }
}
