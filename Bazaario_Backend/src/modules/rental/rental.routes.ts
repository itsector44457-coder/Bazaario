import { Router } from 'express';
import * as rentalController from './rental.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();
router.get('/cart', verifyToken('shopper'), rentalController.getCart);
router.delete('/cart/:id', verifyToken('shopper'), rentalController.removeCartItem);
router.post('/cart', verifyToken('shopper'), rentalController.addToCart);
router.get('/orders', verifyToken('shopper'), rentalController.listOrders);
router.post('/orders', verifyToken('shopper'), rentalController.placeOrder);
router.get('/', rentalController.list);
router.get('/:id', rentalController.getOne);
router.post('/', verifyToken('seller'), rentalController.create);

export default router;
