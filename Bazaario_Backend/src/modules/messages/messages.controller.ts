import { Request, Response, NextFunction } from 'express';
import * as messagesService from './messages.service';
import { success } from '../../utils/response';

export async function getConversations(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await messagesService.getConversations(req.user!.id)); } catch (err) { next(err); }
}

export async function getMessages(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { messages, meta } = await messagesService.getMessages(req.user!.id, req.params.shopId, req.query);
    success(res, messages, meta);
  } catch (err) { next(err); }
}

export async function send(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(
      res,
      await messagesService.sendMessage(
        req.user!.id,
        req.params.shopId,
        req.body.content as string,
        req.body.receiver_id as string | undefined
      ),
      undefined,
      201
    );
  } catch (err) { next(err); }
}

export async function markRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await messagesService.markRead(req.user!.id, req.params.shopId);
    success(res, { read: true });
  } catch (err) { next(err); }
}
