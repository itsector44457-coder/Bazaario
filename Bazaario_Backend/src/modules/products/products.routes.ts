import { Router } from 'express';
import * as productsController from './products.controller';
import { verifyToken } from '../../middleware/auth';
import { handleFileUpload } from '../../middleware/upload';

const router = Router();
router.get('/facets', productsController.facets);
router.get('/trending', productsController.trending);
router.get('/deals', productsController.deals);
router.get('/', productsController.list);
router.post('/images/upload', verifyToken('seller'), handleFileUpload, productsController.uploadImage);
router.get('/:id', productsController.getOne);
router.post('/:id/reviews', verifyToken('shopper'), productsController.addReview);
router.post('/', verifyToken('seller'), productsController.create);
router.patch('/:id', verifyToken('seller'), productsController.update);
router.delete('/:id', verifyToken('seller'), productsController.remove);

export default router;
