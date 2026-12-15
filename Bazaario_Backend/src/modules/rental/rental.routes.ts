import { Router } from 'express';
import * as rentalController from './rental.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();
router.get('/cart', verifyToken(), rentalController.getCart);
router.delete('/cart/:id', verifyToken(), rentalController.removeCartItem);
router.post('/cart', verifyToken(), rentalController.addToCart);
router.get('/orders', verifyToken(), rentalController.listOrders);
router.post('/orders', verifyToken(), rentalController.placeOrder);
router.get('/', rentalController.list);
router.get('/:id', rentalController.getOne);
router.post('/', verifyToken('seller'), rentalController.create);

export default router;
