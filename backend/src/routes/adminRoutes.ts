import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import {
  adminCreateProduct,
  adminDeleteProduct,
  adminListOrders,
  adminListProducts,
  adminLogin,
  adminUpdateOrderStatus,
  adminUpdateProduct,
  adminUpdateStoreSettings,
  adminUploadImages,
  getAdminProfile,
} from '../controllers/adminController';
import { requireAdminAuth } from '../middleware/auth';
import { uploadProductImage } from '../middleware/upload';

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 200 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many login attempts. Try again shortly.', code: 'RATE_LIMITED' },
});

export const adminRouter = Router();

adminRouter.post('/login', loginLimiter, adminLogin);

adminRouter.use(requireAdminAuth);
adminRouter.get('/me', getAdminProfile);
adminRouter.get('/products', adminListProducts);
adminRouter.post('/products', adminCreateProduct);
adminRouter.put('/products/:id', adminUpdateProduct);
adminRouter.delete('/products/:id', adminDeleteProduct);
adminRouter.post('/upload', uploadProductImage.array('images', 6), adminUploadImages);
adminRouter.get('/orders', adminListOrders);
adminRouter.patch('/orders/:id/status', adminUpdateOrderStatus);
adminRouter.put('/settings', adminUpdateStoreSettings);
