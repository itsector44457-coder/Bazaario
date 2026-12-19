import { Router } from 'express';
import * as adminController from './admin.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();
router.use(verifyToken('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/shops', adminController.getShops);
router.get('/shops/:id', adminController.getShopDetail);
router.patch('/shops/:id/documents/:docId', adminController.updateShopDocumentStatus);
router.post('/shops/:id/approve', adminController.approveShop);
router.post('/shops/:id/reject', adminController.rejectShop);
router.post('/shops/:id/suspend', adminController.suspendShop);
router.get('/users', adminController.getUsers);
router.patch('/users/:id/ban', adminController.banUser);
router.get('/products/flagged', adminController.getFlaggedProducts);
router.post('/products/:id/moderate', adminController.moderateProduct);
router.get('/orders', adminController.getOrders);
router.get('/categories', adminController.getCategories);
router.post('/categories', adminController.createCategory);
router.patch('/categories/:id', adminController.updateCategory);
router.delete('/categories/:id', adminController.deleteCategory);
router.get('/commission', adminController.getCommission);
router.patch('/commission', adminController.updateCommission);
router.get('/payouts', adminController.getPayouts);
router.post('/payouts/process', adminController.processPayouts);

export default router;
