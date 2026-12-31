import { Router } from 'express';
import * as shopsController from './shops.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();
router.get('/', shopsController.list);
router.get('/states', shopsController.states);
router.get('/states/:state/cities', shopsController.stateCities);
router.get('/:id', shopsController.getOne);
router.post('/', verifyToken('shopper', 'seller'), shopsController.create);
router.patch('/:id', verifyToken('seller'), shopsController.update);
router.get('/:id/products', shopsController.getProducts);
router.get('/:id/reviews', shopsController.getReviews);

export default router;
