import { Router, raw } from 'express';
import * as paymentsController from './payments.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();

router.post('/create-order', verifyToken(), paymentsController.createOrder);
router.post('/verify', verifyToken(), paymentsController.verify);
router.post('/confirm-demo', verifyToken(), paymentsController.confirmDemo);
router.post('/webhook', raw({ type: 'application/json' }), paymentsController.webhook);

export default router;
