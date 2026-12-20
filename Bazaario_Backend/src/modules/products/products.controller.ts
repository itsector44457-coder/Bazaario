import { Request, Response, NextFunction } from 'express';
import * as productsService from './products.service';
import { success } from '../../utils/response';
import { AppError } from '../../middleware/errorHandler';

export async function uploadImage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const fileUrl = (req as Request & { fileUrl?: string }).fileUrl;
    if (!fileUrl) {
      throw new AppError(400, 'FILE_REQUIRED', 'Choose an image to upload');
    }
    success(res, { url: fileUrl }, undefined, 201);
  } catch (err) { next(err); }
}

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { products, meta } = await productsService.listProducts(req.query);
    success(res, products, meta);
  } catch (err) { next(err); }
}

export async function facets(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await productsService.getProductFacets());
  } catch (err) { next(err); }
}

export async function trending(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await productsService.getTrending(req.query));
  } catch (err) { next(err); }
}

export async function deals(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await productsService.getDeals(req.query));
  } catch (err) { next(err); }
}

export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await productsService.getProduct(req.params.id));
  } catch (err) { next(err); }
}

export async function addReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await productsService.addProductReview(req.params.id, req.user!.id, req.body), undefined, 201);
  } catch (err) { next(err); }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await productsService.createProduct(req.user!.id, req.body), undefined, 201);
  } catch (err) { next(err); }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await productsService.updateProduct(req.params.id, req.user!.id, req.body));
  } catch (err) { next(err); }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await productsService.deleteProduct(req.params.id, req.user!.id);
    success(res, { deleted: true });
  } catch (err) { next(err); }
}
