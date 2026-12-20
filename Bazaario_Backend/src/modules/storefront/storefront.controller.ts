import { Request, Response, NextFunction } from 'express';
import * as storefrontService from './storefront.service';
import { success } from '../../utils/response';
import { AppError } from '../../middleware/errorHandler';

// ── Public endpoints ──────────────────────────────────────────────────────────

export async function getPublic(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await storefrontService.getPublicStorefront());
  } catch (err) {
    next(err);
  }
}

export async function getPopup(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await storefrontService.getStartupPopup());
  } catch (err) {
    next(err);
  }
}

export async function getShowcase(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await storefrontService.getShowcaseProducts(req.query));
  } catch (err) {
    next(err);
  }
}

// ── Admin endpoints ───────────────────────────────────────────────────────────

export async function adminGetPopup(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await storefrontService.getStartupPopup());
  } catch (err) {
    next(err);
  }
}

export async function adminUpdatePopup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await storefrontService.updateStartupPopup(req.body ?? {}));
  } catch (err) {
    next(err);
  }
}

export async function adminUploadImage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const fileUrl = (req as Request & { fileUrl?: string }).fileUrl;
    if (!fileUrl) {
      throw new AppError(400, 'FILE_REQUIRED', 'Choose an image to upload');
    }
    success(res, { url: fileUrl }, undefined, 201);
  } catch (err) {
    next(err);
  }
}

export async function adminGetDeals(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const [config, products] = await Promise.all([
      storefrontService.getDealsConfig(),
      storefrontService.listAdminCurationProducts({ limit: '100' }),
    ]);
    success(res, { config, products });
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateDealsConfig(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await storefrontService.updateDealsConfig(req.body ?? {}));
  } catch (err) {
    next(err);
  }
}

export async function adminGetShowcase(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const [config, products] = await Promise.all([
      storefrontService.getMarketplaceShowcase(),
      storefrontService.listAdminCurationProducts({ limit: '100' }),
    ]);
    success(res, { config, products });
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateShowcaseConfig(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await storefrontService.updateMarketplaceShowcase(req.body ?? {}));
  } catch (err) {
    next(err);
  }
}

export async function adminGetProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await storefrontService.listAdminCurationProducts(req.query));
  } catch (err) {
    next(err);
  }
}

export async function adminUpdateProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    success(res, await storefrontService.updateProductCuration(req.params.id, req.body ?? {}));
  } catch (err) {
    next(err);
  }
}
