import { Router } from 'express';
import * as usersController from './users.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();

router.get('/me', verifyToken(), usersController.getMe);
router.patch('/me', verifyToken(), usersController.updateMe);
router.get('/me/addresses', verifyToken('shopper'), usersController.getAddresses);
router.post('/me/addresses', verifyToken('shopper'), usersController.addAddress);
router.delete('/me/addresses/:id', verifyToken('shopper'), usersController.deleteAddress);

export default router;
