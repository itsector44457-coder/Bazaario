import { Router } from 'express';
import * as usersController from './users.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();
router.use(verifyToken());

router.get('/me', usersController.getMe);
router.patch('/me', usersController.updateMe);
router.get('/me/addresses', usersController.getAddresses);
router.post('/me/addresses', usersController.addAddress);
router.delete('/me/addresses/:id', usersController.deleteAddress);

export default router;
