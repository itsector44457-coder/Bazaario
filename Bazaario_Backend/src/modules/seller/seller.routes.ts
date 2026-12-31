import { Router } from 'express';
import * as sellerController from './seller.controller';
import { verifyToken } from '../../middleware/auth';
import { parseSingleFile } from '../../middleware/upload';

const router = Router();
router.use(verifyToken('seller'));

router.get('/dashboard', sellerController.getDashboard);
router.get('/products', sellerController.getProducts);
router.patch('/products/bulk-stock', sellerController.bulkUpdateStock);
router.get('/orders', sellerController.getOrders);
router.patch('/orders/:id/status', sellerController.updateOrderStatus);
router.get('/earnings', sellerController.getEarnings);
router.post('/payouts/request', sellerController.requestPayout);
router.get('/settings', sellerController.getSettings);
router.patch('/settings', sellerController.updateSettings);
router.post('/verification/upload', parseSingleFile, sellerController.uploadVerification);
router.get('/verification/documents', sellerController.getVerificationDocuments);
router.get('/categories', sellerController.getCategories);
router.post('/categories', sellerController.createSubcategory);
router.delete('/categories/:id', sellerController.deleteSubcategory);

export default router;
