import { Request, Response, NextFunction } from 'express';
import * as notificationsService from './notifications.service';
import { success } from '../../utils/response';

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { notifications, meta } = await notificationsService.listNotifications(req.user!.id, req.query);
    success(res, notifications, meta);
  } catch (err) { next(err); }
}

export async function unreadCount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await notificationsService.getUnreadCount(req.user!.id));
  } catch (err) { next(err); }
}

export async function markRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await notificationsService.markRead(req.params.id, req.user!.id));
  } catch (err) { next(err); }
}

export async function markAllRead(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await notificationsService.markAllRead(req.user!.id));
  } catch (err) { next(err); }
}
