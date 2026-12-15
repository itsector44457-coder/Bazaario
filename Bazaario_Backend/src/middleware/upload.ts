import multer from 'multer';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { Request, Response, NextFunction } from 'express';
import path from 'path';
import crypto from 'crypto';
import { env, isConfiguredSecret } from '../config/env';
import { AppError } from './errorHandler';

// Multer memory storage (files go to buffer, then S3)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      cb(new AppError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, and WebP images are allowed'));
      return;
    }
    cb(null, true);
  },
});

export const uploadSingle = upload.single('file');
export const uploadMultiple = upload.array('files', 5);

// R2/S3 client
let s3: S3Client | null = null;
if (
  isConfiguredSecret(env.R2_ACCOUNT_ID) &&
  isConfiguredSecret(env.R2_ACCESS_KEY_ID) &&
  isConfiguredSecret(env.R2_SECRET_ACCESS_KEY)
) {
  s3 = new S3Client({
    region: 'auto',
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: env.R2_ACCESS_KEY_ID,
      secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
  });
}

export async function uploadToR2(
  buffer: Buffer,
  originalName: string,
  mimetype: string
): Promise<string> {
  const ext = path.extname(originalName);
  const key = `uploads/${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;

  if (!s3) {
    // Dev fallback — return placeholder URL
    return `${env.R2_PUBLIC_URL}/${key}`;
  }

  await s3.send(
    new PutObjectCommand({
      Bucket: env.R2_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: mimetype,
    })
  );

  return `${env.R2_PUBLIC_URL}/${key}`;
}

// Middleware: upload single file to R2, attach URL to req.fileUrl
export function handleFileUpload(req: Request, res: Response, next: NextFunction): void {
  uploadSingle(req, res, async (err) => {
    if (err instanceof multer.MulterError) {
      next(new AppError(400, 'FILE_TOO_LARGE', 'File size exceeds 5MB limit'));
      return;
    }
    if (err) {
      next(err);
      return;
    }
    if (req.file) {
      try {
        const url = await uploadToR2(req.file.buffer, req.file.originalname, req.file.mimetype);
        (req as Request & { fileUrl: string }).fileUrl = url;
      } catch {
        next(new AppError(500, 'UPLOAD_FAILED', 'File upload failed'));
        return;
      }
    }
    next();
  });
}
