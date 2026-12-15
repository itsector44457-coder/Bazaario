import { Router } from 'express';
import * as sellerController from './seller.controller';
import { verifyToken } from '../../middleware/auth';
import { handleFileUpload } from '../../middleware/upload';

const router = Router();
router.use(verifyToken('seller'));

router.get('/dashboard', sellerController.getDashboard);
router.get('/products', sellerController.getProducts);
router.patch('/products/bulk-stock', sellerController.bulkUpdateStock);
router.get('/orders', sellerController.getOrders);
router.patch('/orders/:id/status', sellerController.updateOrderStatus);
router.get('/earnings', sellerController.getEarnings);
router.get('/settings', sellerController.getSettings);
router.patch('/settings', sellerController.updateSettings);
router.post('/verification/upload', handleFileUpload, sellerController.uploadVerification);

export default router;
