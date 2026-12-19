import { Router } from 'express';
import * as notificationsController from './notifications.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();

router.use(verifyToken());
router.get('/', notificationsController.list);
router.get('/unread-count', notificationsController.unreadCount);
router.patch('/read-all', notificationsController.markAllRead);
router.patch('/:id/read', notificationsController.markRead);

export default router;
