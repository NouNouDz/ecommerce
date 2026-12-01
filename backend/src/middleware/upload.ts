import crypto from 'crypto';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { AppError } from './errorHandler';

export const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');
export const PRODUCT_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'products');

fs.mkdirSync(PRODUCT_UPLOADS_DIR, { recursive: true });

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(PRODUCT_UPLOADS_DIR, { recursive: true });
    cb(null, PRODUCT_UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES[file.mimetype] || '.jpg';
    const randomName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, randomName);
  },
});

export const uploadProductImage = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 6,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
      cb(new AppError('Only JPG, PNG, and WebP images are allowed', 400, 'INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});
