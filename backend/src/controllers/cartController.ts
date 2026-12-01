import type { CartValidationResult, ValidatedCartItem } from '@store/shared';
import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Product } from '../models';

export const validateCartSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantName: z.string().trim().optional(),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .max(50),
});

export async function validateCart(req: Request, res: Response): Promise<void> {
  const parsed = validateCartSchema.parse(req.body);

  // Merge duplicate (productId, variantName) lines cleanly
  const mergedMap = new Map<string, { productId: string; variantName?: string; quantity: number }>();
  for (const item of parsed.items) {
    const key = `${item.productId}::${item.variantName || ''}`;
    const existing = mergedMap.get(key);
    if (existing) {
      existing.quantity = Math.min(20, existing.quantity + item.quantity);
    } else {
      mergedMap.set(key, { ...item });
    }
  }

  const normalizedItems = Array.from(mergedMap.values());
  const validObjectIds = normalizedItems
    .map((i) => i.productId)
    .filter((id) => mongoose.isValidObjectId(id));

  const products = await Product.find({
    _id: { $in: validObjectIds },
    isActive: true,
  })
    .populate('brand')
    .lean();

  const productById = new Map(products.map((p) => [String(p._id), p]));

  const validatedItems: ValidatedCartItem[] = [];
  const issues: CartValidationResult['issues'] = [];
  let subtotalDzd = 0;

  for (const line of normalizedItems) {
    const product = productById.get(line.productId);
    if (!product) {
      issues.push({
        productId: line.productId,
        variantName: line.variantName,
        code: 'not_found',
        availableStock: 0,
      });
      continue;
    }

    let availableStock = product.totalStock;
    let colorHex: string | undefined;
    let image = product.images[0] || '';
    let matchedVariantName = line.variantName;

    if (product.variants && product.variants.length > 0) {
      const variant = line.variantName
        ? product.variants.find((v: any) => v.name.toLowerCase() === line.variantName!.toLowerCase())
        : product.variants[0];

      if (!variant) {
        issues.push({
          productId: line.productId,
          variantName: line.variantName,
          code: 'not_found',
          availableStock: 0,
        });
        continue;
      }

      matchedVariantName = variant.name;
      availableStock = variant.stock;
      colorHex = variant.colorHex;
      if (variant.image) image = variant.image;
    }

    if (availableStock <= 0) {
      issues.push({
        productId: line.productId,
        variantName: matchedVariantName,
        code: 'out_of_stock',
        availableStock: 0,
      });
    } else if (line.quantity > availableStock) {
      issues.push({
        productId: line.productId,
        variantName: matchedVariantName,
        code: 'insufficient_stock',
        availableStock,
      });
    }

    const effectiveQty = availableStock > 0 ? Math.min(line.quantity, availableStock) : 0;
    const lineTotalDzd = effectiveQty * product.priceDzd;
    subtotalDzd += lineTotalDzd;

    validatedItems.push({
      productId: String(product._id),
      slug: product.slug,
      nameFr: product.nameFr,
      nameAr: product.nameAr,
      brandName: (product.brand as any)?.name || '',
      variantName: matchedVariantName,
      colorHex,
      unitPriceDzd: product.priceDzd,
      compareAtPriceDzd: product.compareAtPriceDzd ?? null,
      quantity: line.quantity,
      availableStock,
      lineTotalDzd,
      image,
      inStock: availableStock >= line.quantity && availableStock > 0,
      adjusted: line.quantity > availableStock,
    });
  }

  res.json({
    valid: issues.length === 0 && validatedItems.length > 0,
    items: validatedItems,
    subtotalDzd,
    issues,
  });
}
