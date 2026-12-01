import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { AppError } from '../middleware/errorHandler';
import {
  Brand,
  Category,
  Product,
  toBrandDTO,
  toCategoryDTO,
  toProductDTO,
} from '../models';

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listCategories(_req: Request, res: Response): Promise<void> {
  const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, nameFr: 1 }).lean();
  res.json(categories.map(toCategoryDTO));
}

export async function listBrands(_req: Request, res: Response): Promise<void> {
  const brands = await Brand.find({ isActive: true }).sort({ name: 1 }).lean();
  res.json(brands.map(toBrandDTO));
}

export async function listProducts(req: Request, res: Response): Promise<void> {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const categoryParam = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const brandParam = typeof req.query.brand === 'string' ? req.query.brand.trim() : '';
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
  const featured = req.query.featured === 'true';
  const newArrival = req.query.newArrival === 'true';
  const bestSeller = req.query.bestSeller === 'true';
  const onSale = req.query.onSale === 'true';
  const sortParam = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));

  const filter: Record<string, any> = { isActive: true };

  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [
      { nameFr: pattern },
      { nameAr: pattern },
      { shortDescriptionFr: pattern },
      { shortDescriptionAr: pattern },
      { descriptionFr: pattern },
    ];
  }

  if (categoryParam) {
    if (mongoose.isValidObjectId(categoryParam)) {
      filter.category = categoryParam;
    } else {
      const cat = await Category.findOne({ slug: categoryParam.toLowerCase(), isActive: true }).lean();
      if (!cat) {
        res.json({ items: [], total: 0, page, limit, totalPages: 0 });
        return;
      }
      filter.category = cat._id;
    }
  }

  if (brandParam) {
    if (mongoose.isValidObjectId(brandParam)) {
      filter.brand = brandParam;
    } else {
      const brand = await Brand.findOne({ slug: brandParam.toLowerCase(), isActive: true }).lean();
      if (!brand) {
        res.json({ items: [], total: 0, page, limit, totalPages: 0 });
        return;
      }
      filter.brand = brand._id;
    }
  }

  if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
    filter.priceDzd = {};
    if (Number.isFinite(minPrice)) filter.priceDzd.$gte = minPrice;
    if (Number.isFinite(maxPrice)) filter.priceDzd.$lte = maxPrice;
  }

  if (featured) filter.isFeatured = true;
  if (newArrival) filter.isNewArrival = true;
  if (bestSeller) filter.isBestSeller = true;
  if (onSale) {
    filter.compareAtPriceDzd = { $ne: null };
    filter.$expr = { $gt: ['$compareAtPriceDzd', '$priceDzd'] };
  }

  let sort: Record<string, 1 | -1> = { createdAt: -1 };
  if (sortParam === 'price_asc') sort = { priceDzd: 1, createdAt: -1 };
  else if (sortParam === 'price_desc') sort = { priceDzd: -1, createdAt: -1 };
  else if (sortParam === 'bestseller') sort = { isBestSeller: -1, createdAt: -1 };

  const [total, docs] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .populate('brand')
      .populate('category')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  res.json({
    items: docs.map(toProductDTO),
    total,
    page,
    limit,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  });
}

export async function getProductBySlug(req: Request, res: Response): Promise<void> {
  const slug = String(req.params.slug || '').trim().toLowerCase();
  const productDoc = await Product.findOne({ slug, isActive: true })
    .populate('brand')
    .populate('category')
    .lean();

  if (!productDoc) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  const relatedDocs = await Product.find({
    _id: { $ne: productDoc._id },
    category: (productDoc.category as any)?._id ?? productDoc.category,
    isActive: true,
  })
    .populate('brand')
    .populate('category')
    .sort({ isBestSeller: -1, createdAt: -1 })
    .limit(4)
    .lean();

  res.json({
    product: toProductDTO(productDoc),
    related: relatedDocs.map(toProductDTO),
  });
}
