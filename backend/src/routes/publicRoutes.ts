import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { validateCart } from '../controllers/cartController';
import {
  getProductBySlug,
  listBrands,
  listCategories,
  listProducts,
} from '../controllers/catalogController';
import { listDeliveryWilayas } from '../controllers/deliveryController';
import {
  confirmSatimOrder,
  createOrder,
  downloadSatimReceiptPdf,
  emailSatimReceipt,
  getCaptcha,
  getOrderByNumber,
} from '../controllers/orderController';
import { getStoreConfig } from '../controllers/storeController';

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 500 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many order attempts. Please try again later.', code: 'RATE_LIMITED' },
});

export const publicRouter = Router();

publicRouter.get('/store/config', getStoreConfig);
publicRouter.get('/categories', listCategories);
publicRouter.get('/brands', listBrands);
publicRouter.get('/products', listProducts);
publicRouter.get('/products/:slug', getProductBySlug);
publicRouter.get('/delivery/wilayas', listDeliveryWilayas);
publicRouter.post('/cart/validate', validateCart);
publicRouter.get('/captcha', getCaptcha);
publicRouter.post('/orders', orderLimiter, createOrder);
publicRouter.post('/orders/satim/confirm', confirmSatimOrder);
publicRouter.get('/orders/satim/receipt/:orderId/pdf', downloadSatimReceiptPdf);
publicRouter.post('/orders/satim/email-receipt', emailSatimReceipt);
publicRouter.get('/orders/:orderNumber', getOrderByNumber);
