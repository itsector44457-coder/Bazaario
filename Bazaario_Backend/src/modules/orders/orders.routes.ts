import { Router } from 'express';
import * as ordersController from './orders.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();
router.use(verifyToken('shopper'));

router.post('/', ordersController.place);
router.get('/', ordersController.list);
router.get('/:id', ordersController.getOne);
router.post('/:id/cancel', ordersController.cancel);
router.get('/:id/track', ordersController.track);

export default router;
