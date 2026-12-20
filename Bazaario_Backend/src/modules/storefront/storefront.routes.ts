import { Router } from 'express';
import * as storefrontController from './storefront.controller';

const router = Router();
router.get('/', storefrontController.getPublic);
router.get('/popup', storefrontController.getPopup);
router.get('/showcase', storefrontController.getShowcase);

export default router;
