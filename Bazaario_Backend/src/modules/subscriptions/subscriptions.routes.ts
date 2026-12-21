import { Router } from 'express';
import * as subscriptionsController from './subscriptions.controller';
import { verifyToken } from '../../middleware/auth';
import { raw } from 'express';

const router = Router();

// Public — returns active plan price
router.get('/plan', subscriptionsController.getActivePlan);

// Seller — authenticated
router.post('/create-order', verifyToken('shopper', 'seller'), subscriptionsController.createOrder);
router.post('/verify-payment', verifyToken('shopper', 'seller'), subscriptionsController.verifyPayment);
router.get('/status', verifyToken('shopper', 'seller'), subscriptionsController.getStatus);

// Razorpay webhook — raw body, no auth
router.post('/webhook', raw({ type: 'application/json' }), subscriptionsController.razorpayWebhook);

export default router;
