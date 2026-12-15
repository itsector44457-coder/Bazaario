import { Router } from 'express';
import * as productsController from './products.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();
router.get('/trending', productsController.trending);
router.get('/deals', productsController.deals);
router.get('/', productsController.list);
router.get('/:id', productsController.getOne);
router.post('/:id/reviews', verifyToken(), productsController.addReview);
router.post('/', verifyToken('seller'), productsController.create);
router.patch('/:id', verifyToken('seller'), productsController.update);
router.delete('/:id', verifyToken('seller'), productsController.remove);

export default router;
