import { Router } from 'express';
import * as subscriptionsController from './subscriptions.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();

// Public — returns active plan price (no auth needed)
router.get('/plan', subscriptionsController.getActivePlan);

// Seller — authenticated (shopper or seller can subscribe)
router.post('/create-order', verifyToken('shopper', 'seller'), subscriptionsController.createOrder);
router.get('/status', verifyToken('shopper', 'seller'), subscriptionsController.getStatus);

// PayU callbacks — no auth (PayU posts here)
// Note: express.urlencoded is registered in app.ts BEFORE express.json() for this path
router.post('/payu-callback', subscriptionsController.payuCallback);
router.post('/webhook', subscriptionsController.payuWebhook);

export default router;
