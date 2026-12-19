import { Request, Response, NextFunction } from 'express';
import * as categoriesService from './categories.service';
import { success } from '../../utils/response';

export async function getAll(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await categoriesService.getAllCategories()); } catch (err) { next(err); }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await categoriesService.createCategory(req.body), undefined, 201); } catch (err) { next(err); }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await categoriesService.updateCategory(req.params.id, req.body)); } catch (err) { next(err); }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await categoriesService.deleteCategory(req.params.id)); } catch (err) { next(err); }
}
