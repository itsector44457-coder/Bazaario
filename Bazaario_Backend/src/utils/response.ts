import { Response } from 'express';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function success<T>(
  res: Response,
  data: T,
  meta?: PaginationMeta,
  statusCode = 200
): Response {
  return res.status(statusCode).json({ success: true, data, ...(meta && { meta }) });
}

export function error(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: unknown
): Response {
  return res.status(statusCode).json({
    success: false,
    error: { code, message, ...(details !== undefined ? { details } : {}) },
  });
}
