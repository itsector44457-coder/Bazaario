import { Request, Response, NextFunction } from 'express';
import * as usersService from './users.service';
import { success } from '../../utils/response';

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await usersService.getProfile(req.user!.id)); } catch (err) { next(err); }
}
export async function updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await usersService.updateProfile(req.user!.id, req.body)); } catch (err) { next(err); }
}
export async function getAddresses(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await usersService.getAddresses(req.user!.id)); } catch (err) { next(err); }
}
export async function addAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await usersService.addAddress(req.user!.id, req.body), undefined, 201); } catch (err) { next(err); }
}
export async function deleteAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { await usersService.deleteAddress(req.user!.id, req.params.id); success(res, { deleted: true }); } catch (err) { next(err); }
}
