import { Router } from 'express';
import * as messagesController from './messages.controller';
import { verifyToken } from '../../middleware/auth';

const router = Router();
router.use(verifyToken());

router.get('/conversations', messagesController.getConversations);
router.get('/conversations/:shopId', messagesController.getMessages);
router.post('/conversations/:shopId', messagesController.send);
router.patch('/conversations/:shopId/read', messagesController.markRead);

export default router;
