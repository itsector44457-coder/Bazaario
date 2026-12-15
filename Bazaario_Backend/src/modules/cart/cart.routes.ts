import { Router } from 'express';
import * as cartController from './cart.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();
router.use(verifyToken('shopper'));

router.get('/', cartController.getCart);
router.post('/items', cartController.addItem);
router.patch('/items/:productId', cartController.updateItem);
router.delete('/items/:productId', cartController.removeItem);
router.delete('/', cartController.clearCart);
router.post('/validate-coupon', cartController.validateCoupon);

export default router;
