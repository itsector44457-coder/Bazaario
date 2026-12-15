import { Router } from 'express';
import * as categoriesController from './categories.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();
router.get('/', categoriesController.getAll);
router.post('/', verifyToken('admin'), categoriesController.create);
router.patch('/:id', verifyToken('admin'), categoriesController.update);

export default router;
