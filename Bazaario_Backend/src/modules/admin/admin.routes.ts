import { Router } from 'express';
import * as adminController from './admin.controller';
import * as storefrontController from '../storefront/storefront.controller';
import * as subscriptionService from '../subscriptions/subscriptions.service';
import { verifyToken } from '../../middleware/auth';
import { handleFileUpload } from '../../middleware/upload';
import { success } from '../../utils/response';

const router = Router();
router.use(verifyToken('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/shops', adminController.getShops);
router.post('/shops', adminController.createShop);
router.get('/shops/:id', adminController.getShopDetail);
router.post('/shops/:id/products', adminController.createShopProduct);
router.patch('/shops/:id/documents/:docId', adminController.updateShopDocumentStatus);
router.post('/shops/:id/document-request', adminController.requestShopDocument);
router.post('/shops/:id/approve', adminController.approveShop);
router.post('/shops/:id/reject', adminController.rejectShop);
router.post('/shops/:id/suspend', adminController.suspendShop);
router.patch('/shops/:id/location', adminController.updateShopLocation);
router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUserDetail);
router.patch('/users/:id/ban', adminController.banUser);
router.post('/users/:id/convert-to-seller', adminController.convertUserToSeller);
router.delete('/users/:id', adminController.deleteUser);
router.get('/products/flagged', adminController.getFlaggedProducts);
router.post('/products/:id/moderate', adminController.moderateProduct);
router.get('/orders', adminController.getOrders);
router.patch('/orders/:id/status', adminController.updateOrderStatus);
router.get('/categories', adminController.getCategories);
router.post('/categories', adminController.createCategory);
router.patch('/categories/:id', adminController.updateCategory);
router.delete('/categories/:id', adminController.deleteCategory);
router.get('/commission', adminController.getCommission);
router.patch('/commission', adminController.updateCommission);
router.get('/payouts', adminController.getPayouts);
router.post('/payouts/process', adminController.processPayouts);
router.get('/payments', adminController.getPayments);
router.get('/payments/:paymentId', adminController.getPaymentDetail);

// Storefront curation (Startup Popup, Deals of the Day, Made Local Showcase)
router.get('/storefront/popup', storefrontController.adminGetPopup);
router.patch('/storefront/popup', storefrontController.adminUpdatePopup);
router.post('/storefront/upload', handleFileUpload, storefrontController.adminUploadImage);
router.get('/storefront/deals', storefrontController.adminGetDeals);
router.patch('/storefront/deals/config', storefrontController.adminUpdateDealsConfig);
router.get('/storefront/showcase', storefrontController.adminGetShowcase);
router.patch('/storefront/showcase/config', storefrontController.adminUpdateShowcaseConfig);
router.get('/storefront/products', storefrontController.adminGetProducts);
router.patch('/storefront/products/:id', storefrontController.adminUpdateProduct);

// Subscription plan management
router.get('/subscription-plans', async (_req, res, next) => {
  try { success(res, await subscriptionService.adminGetPlans()); } catch (err) { next(err); }
});
router.post('/subscription-plans', async (req, res, next) => {
  try { success(res, await subscriptionService.adminCreatePlan(req.body), undefined, 201); } catch (err) { next(err); }
});
router.patch('/subscription-plans/:id', async (req, res, next) => {
  try { success(res, await subscriptionService.adminUpdatePlan(req.params.id, req.body)); } catch (err) { next(err); }
});


// Super Admin Email Center — apni email (connect@) connect karo + kisi shop ko email bhejo
router.get('/email/templates', adminController.listEmailTemplates);
router.post('/email/preview', adminController.previewEmail);
router.get('/email/settings', adminController.getEmailSettings);
router.put('/email/settings', adminController.saveEmailSettings);
router.post('/email/settings/test-connection', adminController.testEmailConnection);
router.post('/email/test', adminController.sendTestEmail);
router.post('/email/send-to-shop', adminController.sendShopEmail);
router.post('/email/send-to-user', adminController.sendUserEmail);
router.post('/email/send-custom', adminController.sendCustomEmail);
router.post('/email/broadcast', adminController.broadcastEmail);
router.get('/email/logs', adminController.getEmailLogs);

// Demo catalogue — 6 shops + 54 products ek click me (idempotent)
router.post('/demo-catalog/seed', adminController.seedDemoCatalog);

export default router;
