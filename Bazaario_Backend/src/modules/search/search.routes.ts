import { Router } from 'express';
import * as searchController from './search.controller';

const router = Router();
router.get('/', searchController.search);
router.get('/suggestions', searchController.suggest);

export default router;
