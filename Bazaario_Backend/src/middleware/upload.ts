import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { Request, Response, NextFunction } from 'express';
import { env, isConfiguredSecret } from '../config/env';
import { AppError } from './errorHandler';
import { logger } from '../config/logger';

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

export function parseSingleFile(req: Request, res: Response, next: NextFunction): void {
  uploadSingle(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      next(new AppError(400, 'FILE_TOO_LARGE', 'File size exceeds 5MB limit'));
      return;
    }
    if (err) {
      next(err);
      return;
    }
    next();
  });
}

const cloudinaryConfigured =
  isConfiguredSecret(env.CLOUDINARY_CLOUD_NAME) &&
  isConfiguredSecret(env.CLOUDINARY_API_KEY) &&
  isConfiguredSecret(env.CLOUDINARY_API_SECRET);

if (cloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

// Sniff the actual image type from magic bytes — the multipart-declared
// mimetype is attacker-controlled and must not be trusted on its own.
function sniffImageMime(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

async function uploadImage(
  buffer: Buffer,
  mimetype: string,
  type: 'upload' | 'authenticated'
): Promise<{ fileUrl: string; publicId: string }> {
  if (!cloudinaryConfigured) {
    throw new AppError(503, 'STORAGE_NOT_CONFIGURED', 'Image storage is not configured');
  }

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimetype)) {
    throw new AppError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, and WebP images are allowed');
  }
  if (sniffImageMime(buffer) !== mimetype) {
    throw new AppError(400, 'INVALID_FILE_TYPE', 'File content does not match an allowed image type');
  }

  const result = await new Promise<{ fileUrl: string; publicId: string }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: env.CLOUDINARY_FOLDER, resource_type: 'image', type },
      (error, uploaded) => {
        if (error) {
          logger.error('Cloudinary image upload failed');
          reject(new AppError(502, 'IMAGE_UPLOAD_FAILED', 'Image upload failed. Please try again.'));
          return;
        }
        if (!uploaded?.secure_url || !uploaded.public_id) {
          reject(new AppError(502, 'IMAGE_UPLOAD_FAILED', 'Image provider returned no image URL'));
          return;
        }
        resolve({ fileUrl: uploaded.secure_url, publicId: uploaded.public_id });
      }
    );
    stream.end(buffer);
  });

  return result;
}

export async function uploadToCloudinary(
  buffer: Buffer,
  _originalName: string,
  mimetype: string
): Promise<string> {
  const result = await uploadImage(buffer, mimetype, 'upload');
  return result.fileUrl;
}

export async function uploadPrivateToCloudinary(
  buffer: Buffer,
  mimetype: string
): Promise<{ fileUrl: string; publicId: string }> {
  return uploadImage(buffer, mimetype, 'authenticated');
}

export function createSignedPrivateImageUrl(publicId: string): string {
  if (!cloudinaryConfigured) {
    throw new AppError(503, 'STORAGE_NOT_CONFIGURED', 'Image storage is not configured');
  }
  return cloudinary.url(publicId, {
    secure: true,
    type: 'authenticated',
    sign_url: true,
    expires_at: Math.floor(Date.now() / 1000) + 300,
  });
}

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
        const url = await uploadToCloudinary(req.file.buffer, req.file.originalname, req.file.mimetype);
        (req as Request & { fileUrl: string }).fileUrl = url;
      } catch (uploadError) {
        next(uploadError);
        return;
      }
    }
    next();
  });
}
