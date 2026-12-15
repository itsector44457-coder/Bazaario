import { Router } from 'express';
import * as wishlistController from './wishlist.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();
router.use(verifyToken('shopper'));

router.get('/', wishlistController.list);
router.post('/:productId', wishlistController.toggle);
router.delete('/:productId', wishlistController.remove);

export default router;
