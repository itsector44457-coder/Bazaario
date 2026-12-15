import { Request, Response, NextFunction } from 'express';
import * as searchService from './search.service';
import { success } from '../../utils/response';

export async function search(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { const { results, meta } = await searchService.search(req.query); success(res, results, meta); } catch (err) { next(err); }
}
export async function suggest(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { success(res, await searchService.suggestions(String(req.query.q || ''))); } catch (err) { next(err); }
}
