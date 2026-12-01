import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';
import mongoose from 'mongoose';
import { z } from 'zod';
import { env } from '../config/env';
import type { AuthenticatedAdminRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import {
  AdminUser,
  Brand,
  Category,
  Order,
  Product,
  StoreSettings,
  toOrderDTO,
  toProductDTO,
} from '../models';
import { getOrInitStoreSettings } from './storeController';

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
});

const specSchema = z.object({
  label: z.string().trim().min(1),
  value: z.string().trim().min(1),
});

const variantSchema = z.object({
  name: z.string().trim().min(1),
  colorHex: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/),
  sku: z.string().trim().min(1),
  stock: z.number().int().min(0),
  image: z.string().trim().optional(),
});

const productUpsertSchema = z.object({
  nameFr: z.string().trim().min(2).max(160),
  nameAr: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180).optional(),
  brandId: z.string().min(1),
  categoryId: z.string().min(1),
  priceDzd: z.number().positive(),
  compareAtPriceDzd: z.number().positive().nullable().optional(),
  shortDescriptionFr: z.string().trim().min(4).max(300),
  shortDescriptionAr: z.string().trim().min(4).max(300),
  descriptionFr: z.string().trim().min(10).max(4000),
  descriptionAr: z.string().trim().min(10).max(4000),
  specsFr: z.array(specSchema).optional().default([]),
  specsAr: z.array(specSchema).optional().default([]),
  images: z.array(z.string().trim().min(1)).min(1, 'At least one product image is required'),
  variants: z.array(variantSchema).optional().default([]),
  totalStock: z.number().int().min(0).optional().default(0),
  isFeatured: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isBestSeller: z.boolean().optional().default(false),
  warrantyFr: z.string().trim().max(500).optional().default(''),
  warrantyAr: z.string().trim().max(500).optional().default(''),
  deliveryNoteFr: z.string().trim().max(500).optional().default(''),
  deliveryNoteAr: z.string().trim().max(500).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

const orderStatusSchema = z.object({
  orderStatus: z.enum([
    'pending',
    'confirmed',
    'preparing',
    'shipped',
    'delivered',
    'cancelled',
  ]),
  note: z.string().trim().max(250).optional(),
});

const settingsSchema = z.object({
  storeNameFr: z.string().trim().min(2).max(120),
  storeNameAr: z.string().trim().min(2).max(120),
  taglineFr: z.string().trim().min(2).max(200),
  taglineAr: z.string().trim().min(2).max(200),
  phone: z.string().trim().min(3).max(80),
  whatsapp: z.string().trim().min(3).max(80),
  email: z.string().trim().min(3).max(120),
  addressFr: z.string().trim().min(3).max(250),
  addressAr: z.string().trim().min(3).max(250),
  hoursFr: z.string().trim().min(3).max(150),
  hoursAr: z.string().trim().min(3).max(150),
  legalEntityPlaceholderFr: z.string().trim().max(200).optional().default(''),
  legalEntityPlaceholderAr: z.string().trim().max(200).optional().default(''),
  rcPlaceholder: z.string().trim().max(120).optional().default(''),
  nifPlaceholder: z.string().trim().max(120).optional().default(''),
  nisPlaceholder: z.string().trim().max(120).optional().default(''),
  artPlaceholder: z.string().trim().max(120).optional().default(''),
});

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export async function adminLogin(req: Request, res: Response): Promise<void> {
  const { email, password } = loginSchema.parse(req.body);
  const admin = await AdminUser.findOne({ email: email.toLowerCase(), isActive: true });
  if (!admin) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const token = jwt.sign(
    {
      sub: String(admin._id),
      email: admin.email,
      name: admin.name,
      role: 'admin' as const,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN } as SignOptions,
  );

  res.json({
    token,
    admin: {
      id: String(admin._id),
      name: admin.name,
      email: admin.email,
    },
  });
}

export async function getAdminProfile(
  req: AuthenticatedAdminRequest,
  res: Response,
): Promise<void> {
  res.json({ admin: req.admin });
}

export async function adminListProducts(req: Request, res: Response): Promise<void> {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const filter: Record<string, any> = {};
  if (q) {
    const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ nameFr: pattern }, { nameAr: pattern }, { slug: pattern }];
  }

  const docs = await Product.find(filter)
    .populate('brand')
    .populate('category')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ items: docs.map(toProductDTO) });
}

export async function adminCreateProduct(req: Request, res: Response): Promise<void> {
  const data = productUpsertSchema.parse(req.body);

  if (!mongoose.isValidObjectId(data.brandId) || !mongoose.isValidObjectId(data.categoryId)) {
    throw new AppError('Invalid brand or category identifier', 400, 'INVALID_REFERENCE');
  }

  const [brand, category] = await Promise.all([
    Brand.findById(data.brandId).lean(),
    Category.findById(data.categoryId).lean(),
  ]);
  if (!brand || !category) {
    throw new AppError('Brand or category not found', 404, 'REFERENCE_NOT_FOUND');
  }

  let baseSlug = slugify(data.slug || data.nameFr);
  if (!baseSlug) baseSlug = `product-${Date.now()}`;
  const existing = await Product.findOne({ slug: baseSlug }).lean();
  const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

  const totalStock =
    data.variants.length > 0
      ? data.variants.reduce((sum, v) => sum + v.stock, 0)
      : data.totalStock;

  const created = await Product.create({
    nameFr: data.nameFr,
    nameAr: data.nameAr,
    slug,
    brand: brand._id,
    category: category._id,
    priceDzd: data.priceDzd,
    compareAtPriceDzd: data.compareAtPriceDzd ?? null,
    shortDescriptionFr: data.shortDescriptionFr,
    shortDescriptionAr: data.shortDescriptionAr,
    descriptionFr: data.descriptionFr,
    descriptionAr: data.descriptionAr,
    specsFr: data.specsFr,
    specsAr: data.specsAr,
    images: data.images,
    variants: data.variants,
    totalStock,
    isFeatured: data.isFeatured,
    isNewArrival: data.isNewArrival,
    isBestSeller: data.isBestSeller,
    warrantyFr: data.warrantyFr,
    warrantyAr: data.warrantyAr,
    deliveryNoteFr: data.deliveryNoteFr,
    deliveryNoteAr: data.deliveryNoteAr,
    isActive: data.isActive,
  });

  const populated = await Product.findById(created._id)
    .populate('brand')
    .populate('category')
    .lean();

  res.status(201).json(toProductDTO(populated!));
}

export async function adminUpdateProduct(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid product ID', 400, 'INVALID_ID');
  }

  const data = productUpsertSchema.partial().parse(req.body);
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  if (data.brandId) {
    if (!mongoose.isValidObjectId(data.brandId)) {
      throw new AppError('Invalid brand ID', 400, 'INVALID_ID');
    }
    product.brand = new mongoose.Types.ObjectId(data.brandId);
  }
  if (data.categoryId) {
    if (!mongoose.isValidObjectId(data.categoryId)) {
      throw new AppError('Invalid category ID', 400, 'INVALID_ID');
    }
    product.category = new mongoose.Types.ObjectId(data.categoryId);
  }

  if (data.nameFr !== undefined) product.nameFr = data.nameFr;
  if (data.nameAr !== undefined) product.nameAr = data.nameAr;
  if (data.slug !== undefined) product.slug = slugify(data.slug);
  if (data.priceDzd !== undefined) product.priceDzd = data.priceDzd;
  if (data.compareAtPriceDzd !== undefined) product.compareAtPriceDzd = data.compareAtPriceDzd;
  if (data.shortDescriptionFr !== undefined) product.shortDescriptionFr = data.shortDescriptionFr;
  if (data.shortDescriptionAr !== undefined) product.shortDescriptionAr = data.shortDescriptionAr;
  if (data.descriptionFr !== undefined) product.descriptionFr = data.descriptionFr;
  if (data.descriptionAr !== undefined) product.descriptionAr = data.descriptionAr;
  if (data.specsFr !== undefined) product.specsFr = data.specsFr;
  if (data.specsAr !== undefined) product.specsAr = data.specsAr;
  if (data.images !== undefined) product.images = data.images;
  if (data.variants !== undefined) product.variants = data.variants;
  if (data.totalStock !== undefined && (!product.variants || product.variants.length === 0)) {
    product.totalStock = data.totalStock;
  }
  if (data.isFeatured !== undefined) product.isFeatured = data.isFeatured;
  if (data.isNewArrival !== undefined) product.isNewArrival = data.isNewArrival;
  if (data.isBestSeller !== undefined) product.isBestSeller = data.isBestSeller;
  if (data.warrantyFr !== undefined) product.warrantyFr = data.warrantyFr;
  if (data.warrantyAr !== undefined) product.warrantyAr = data.warrantyAr;
  if (data.deliveryNoteFr !== undefined) product.deliveryNoteFr = data.deliveryNoteFr;
  if (data.deliveryNoteAr !== undefined) product.deliveryNoteAr = data.deliveryNoteAr;
  if (data.isActive !== undefined) product.isActive = data.isActive;

  await product.save();

  const populated = await Product.findById(product._id)
    .populate('brand')
    .populate('category')
    .lean();

  res.json(toProductDTO(populated!));
}

export async function adminDeleteProduct(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid product ID', 400, 'INVALID_ID');
  }

  const deleted = await Product.findByIdAndDelete(id);
  if (!deleted) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  res.json({ deleted: true, id });
}

export async function adminUploadImages(req: Request, res: Response): Promise<void> {
  const files = (req.files as Express.Multer.File[]) || [];
  if (files.length === 0) {
    throw new AppError('No image files uploaded', 400, 'NO_FILES');
  }

  const urls = files.map((file) => `/uploads/products/${file.filename}`);
  res.status(201).json({ urls });
}

export async function adminListOrders(req: Request, res: Response): Promise<void> {
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  const filter: Record<string, any> = {};
  if (status && status !== 'all') {
    filter.orderStatus = status;
  }
  if (q) {
    const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ orderNumber: pattern }, { customerName: pattern }, { phone: pattern }];
  }

  const orders = await Order.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ items: orders.map((o) => toOrderDTO(o, false)) });
}

export async function adminUpdateOrderStatus(req: Request, res: Response): Promise<void> {
  const id = String(req.params.id || '');
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid order ID', 400, 'INVALID_ID');
  }

  const { orderStatus, note } = orderStatusSchema.parse(req.body);
  const order = await Order.findById(id);
  if (!order) {
    throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
  }

  const previousStatus = order.orderStatus;
  if (previousStatus === orderStatus) {
    res.json(toOrderDTO(order, false));
    return;
  }

  if (previousStatus === 'cancelled' && orderStatus !== 'cancelled') {
    throw new AppError(
      'Cancelled orders cannot be reopened after stock restoration',
      400,
      'CANNOT_REOPEN_CANCELLED',
    );
  }

  // Restore inventory cleanly when cancelling an active order
  if (orderStatus === 'cancelled' && previousStatus !== 'cancelled') {
    for (const item of order.items) {
      if (item.variantName) {
        await Product.updateOne(
          { _id: item.product, 'variants.name': item.variantName },
          { $inc: { 'variants.$.stock': item.quantity, totalStock: item.quantity } },
        );
      } else {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { totalStock: item.quantity } },
        );
      }
    }
  }

  if (orderStatus === 'delivered' && order.paymentMethod === 'cod') {
    order.paymentStatus = 'paid';
  }

  order.orderStatus = orderStatus;
  order.statusHistory.push({
    status: orderStatus,
    note: note || undefined,
    updatedAt: new Date(),
  });

  await order.save();
  res.json(toOrderDTO(order, false));
}

export async function adminUpdateStoreSettings(req: Request, res: Response): Promise<void> {
  const payload = settingsSchema.parse(req.body);
  await getOrInitStoreSettings();
  const updated = await StoreSettings.findOneAndUpdate(
    { singletonKey: 'default' },
    { $set: payload },
    { new: true },
  ).lean();

  res.json(updated);
}
