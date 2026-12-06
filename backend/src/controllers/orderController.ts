import {
  getWilayaByCode,
  isValidWilayaCommune,
  normalizeAlgerianPhone,
} from '@store/shared';
import crypto from 'crypto';
import type { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AppError } from '../middleware/errorHandler';
import {
  Customer,
  DeliveryConfig,
  Order,
  Product,
  toOrderDTO,
  type IOrderItem,
} from '../models';
import { generateCaptchaChallenge, verifyCaptchaToken } from '../services/captchaService';
import { sendSatimReceiptPdfEmail } from '../services/emailService';
import { getPaymentProvider, satimProvider } from '../services/payment/PaymentProvider';
import { generateSatimReceiptPdf } from '../services/receiptPdfService';
import { ensureDeliveryConfigsSeeded } from './deliveryController';
import { getOrInitStoreSettings } from './storeController';

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(3, 'Full name is required').max(120),
  phone: z.string().trim().min(8).max(30),
  wilayaCode: z.string().trim().min(1).max(3),
  commune: z.string().trim().min(2).max(120),
  address: z.string().trim().min(6, 'Detailed address is required').max(300),
  deliveryInstructions: z.string().trim().max(300).optional().default(''),
  paymentMethod: z.enum(['cod', 'satim']).default('cod'),
  locale: z.enum(['fr', 'ar']).optional().default('fr'),
  source: z.enum(['web', 'mobile']).optional().default('web'),
  acceptedTerms: z.boolean().optional(),
  captchaToken: z.string().trim().optional(),
  captchaAnswer: z.string().trim().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantName: z.string().trim().optional(),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1, 'Cart cannot be empty')
    .max(30),
});

interface StockReservation {
  productId: string;
  variantName?: string;
  quantity: number;
}

async function restoreStockReservations(reservations: StockReservation[]): Promise<void> {
  for (const resv of reservations) {
    if (resv.variantName) {
      await Product.updateOne(
        { _id: resv.productId, 'variants.name': resv.variantName },
        { $inc: { 'variants.$.stock': resv.quantity, totalStock: resv.quantity } },
      );
    } else {
      await Product.updateOne(
        { _id: resv.productId },
        { $inc: { totalStock: resv.quantity } },
      );
    }
  }
}

function generateOrderNumber(): string {
  // SATIM certification requirement: 10 positions max, alphanumeric only (no special chars or hyphens).
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Algiers',
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((p) => p.type === type)?.value || '00';
  const datePrefix = `${part('year')}${part('month')}${part('day')}`;
  const alphabet = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `${datePrefix}${suffix}`;
}

export async function getCaptcha(_req: Request, res: Response): Promise<void> {
  res.json(generateCaptchaChallenge());
}

export async function createOrder(req: Request, res: Response): Promise<void> {
  const input = createOrderSchema.parse(req.body);

  const normalizedPhone = normalizeAlgerianPhone(input.phone);
  if (!normalizedPhone) {
    throw new AppError(
      'Invalid Algerian phone number. Use +213 or 05/06/07 format.',
      400,
      'INVALID_PHONE',
    );
  }

  const paddedWilayaCode = input.wilayaCode.trim().padStart(2, '0');
  const wilaya = getWilayaByCode(paddedWilayaCode);
  if (!wilaya) {
    throw new AppError('Invalid Algerian Wilaya', 400, 'INVALID_WILAYA');
  }

  if (!isValidWilayaCommune(paddedWilayaCode, input.commune)) {
    throw new AppError('Invalid Commune for selected Wilaya', 400, 'INVALID_COMMUNE');
  }

  const paymentProvider = getPaymentProvider(input.paymentMethod);
  if (!paymentProvider.isEnabled()) {
    throw new AppError(
      'Selected payment method is currently unavailable. Please choose Cash on Delivery.',
      400,
      'SATIM_NOT_ENABLED',
    );
  }

  if (input.paymentMethod === 'satim') {
    if (!input.acceptedTerms) {
      throw new AppError(
        input.locale === 'ar'
          ? 'يجب الموافقة على شروط البيع والدفع الإلكتروني للمتابعة.'
          : 'Vous devez accepter les conditions générales de vente et de paiement en ligne.',
        400,
        'TERMS_NOT_ACCEPTED',
      );
    }

    if (!verifyCaptchaToken(input.captchaToken || '', input.captchaAnswer || '')) {
      throw new AppError(
        input.locale === 'ar'
          ? 'رمز التحقق (Captcha) غير صحيح أو منتهي الصلاحية.'
          : 'Code de vérification (Captcha) invalide ou expiré.',
        400,
        'INVALID_CAPTCHA',
      );
    }
  }

  await ensureDeliveryConfigsSeeded();
  const deliveryCfg = await DeliveryConfig.findOne({
    wilayaCode: paddedWilayaCode,
    isActive: true,
  }).lean();

  if (!deliveryCfg) {
    throw new AppError('Delivery is not configured for this Wilaya', 400, 'DELIVERY_UNAVAILABLE');
  }

  // Merge duplicate cart items before reserving stock
  const mergedItems = new Map<string, { productId: string; variantName?: string; quantity: number }>();
  for (const item of input.items) {
    if (!mongoose.isValidObjectId(item.productId)) {
      throw new AppError('Invalid product identifier', 400, 'INVALID_PRODUCT_ID');
    }
    const key = `${item.productId}::${item.variantName || ''}`;
    const existing = mergedItems.get(key);
    if (existing) {
      existing.quantity = Math.min(20, existing.quantity + item.quantity);
    } else {
      mergedItems.set(key, { ...item });
    }
  }

  const linesToReserve = Array.from(mergedItems.values());
  const reserved: StockReservation[] = [];
  const orderItems: IOrderItem[] = [];
  let subtotalDzd = 0;

  try {
    for (const line of linesToReserve) {
      const productDoc = await Product.findOne({ _id: line.productId, isActive: true }).lean();
      if (!productDoc) {
        throw new AppError('One or more products are no longer available', 404, 'PRODUCT_NOT_FOUND');
      }

      let matchedVariant: any = null;
      if (productDoc.variants && productDoc.variants.length > 0) {
        matchedVariant = line.variantName
          ? productDoc.variants.find(
              (v: any) => v.name.toLowerCase() === line.variantName!.toLowerCase(),
            )
          : productDoc.variants[0];

        if (!matchedVariant) {
          throw new AppError(
            `Color variant not found for ${productDoc.nameFr}`,
            400,
            'VARIANT_NOT_FOUND',
          );
        }

        const updated = await Product.findOneAndUpdate(
          {
            _id: productDoc._id,
            isActive: true,
            variants: {
              $elemMatch: {
                name: matchedVariant.name,
                stock: { $gte: line.quantity },
              },
            },
          },
          {
            $inc: {
              'variants.$.stock': -line.quantity,
              totalStock: -line.quantity,
            },
          },
          { new: true },
        ).lean();

        if (!updated) {
          throw new AppError(
            `Insufficient stock for ${productDoc.nameFr} (${matchedVariant.name})`,
            409,
            'INSUFFICIENT_STOCK',
            { productId: String(productDoc._id), variantName: matchedVariant.name },
          );
        }

        reserved.push({
          productId: String(productDoc._id),
          variantName: matchedVariant.name,
          quantity: line.quantity,
        });
      } else {
        const updated = await Product.findOneAndUpdate(
          {
            _id: productDoc._id,
            isActive: true,
            totalStock: { $gte: line.quantity },
          },
          {
            $inc: { totalStock: -line.quantity },
          },
          { new: true },
        ).lean();

        if (!updated) {
          throw new AppError(
            `Insufficient stock for ${productDoc.nameFr}`,
            409,
            'INSUFFICIENT_STOCK',
            { productId: String(productDoc._id) },
          );
        }

        reserved.push({
          productId: String(productDoc._id),
          quantity: line.quantity,
        });
      }

      const unitPriceDzd = productDoc.priceDzd;
      const lineTotalDzd = unitPriceDzd * line.quantity;
      subtotalDzd += lineTotalDzd;

      orderItems.push({
        product: productDoc._id as mongoose.Types.ObjectId,
        productNameFr: productDoc.nameFr,
        productNameAr: productDoc.nameAr,
        productSlug: productDoc.slug,
        productImage: matchedVariant?.image || productDoc.images[0] || '',
        variantName: matchedVariant?.name,
        colorHex: matchedVariant?.colorHex,
        unitPriceDzd,
        quantity: line.quantity,
        lineTotalDzd,
      });
    }

    const deliveryFeeDzd = deliveryCfg.feeDzd;
    const totalDzd = subtotalDzd + deliveryFeeDzd;
    const orderNumber = generateOrderNumber();
    const receiptToken = crypto.randomBytes(16).toString('hex');

    const paymentInit = await paymentProvider.initiatePayment({
      orderNumber,
      amountDzd: totalDzd,
      customerName: input.customerName,
      phone: normalizedPhone,
      locale: input.locale,
    });

    const matchedCommune = wilaya.communes.find(
      (c) =>
        c.nameFr.toLowerCase() === input.commune.trim().toLowerCase() ||
        c.nameAr.toLowerCase() === input.commune.trim().toLowerCase(),
    );

    const customer = await Customer.findOneAndUpdate(
      { normalizedPhone },
      {
        $set: {
          fullName: input.customerName,
          phone: normalizedPhone,
          wilayaCode: paddedWilayaCode,
          commune: matchedCommune ? matchedCommune.nameFr : input.commune.trim(),
          address: input.address,
          lastOrderAt: new Date(),
        },
        $inc: { ordersCount: 1 },
      },
      { upsert: true, new: true },
    );

    const order = await Order.create({
      orderNumber,
      receiptToken,
      customer: customer._id,
      customerName: input.customerName,
      phone: normalizedPhone,
      wilayaCode: paddedWilayaCode,
      wilayaNameFr: wilaya.nameFr,
      wilayaNameAr: wilaya.nameAr,
      commune: matchedCommune ? matchedCommune.nameFr : input.commune.trim(),
      address: input.address,
      deliveryInstructions: input.deliveryInstructions || '',
      items: orderItems,
      subtotalDzd,
      deliveryFeeDzd,
      totalDzd,
      paymentMethod: input.paymentMethod,
      paymentStatus: paymentInit.paymentStatus,
      orderStatus: 'pending',
      locale: input.locale,
      source: input.source,
      satimOrderId: paymentInit.providerOrderId,
      statusHistory: [
        {
          status: 'pending',
          note: 'Commande enregistrée',
          updatedAt: new Date(),
        },
      ],
    });

    res.status(201).json({
      order: toOrderDTO(order, true),
      redirectUrl: paymentInit.redirectUrl,
      message: 'Order created successfully',
    });
  } catch (err) {
    if (reserved.length > 0) {
      await restoreStockReservations(reserved).catch((rollbackErr) => {
        console.error('[Stock Rollback Error]', rollbackErr);
      });
    }
    throw err;
  }
}

export async function getOrderByNumber(req: Request, res: Response): Promise<void> {
  const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
  const token = typeof req.query.token === 'string' ? req.query.token.trim() : '';
  const phoneQuery = typeof req.query.phone === 'string' ? req.query.phone.trim() : '';

  const order = await Order.findOne({ orderNumber }).lean();
  if (!order) {
    throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
  }

  const normalizedQueryPhone = phoneQuery ? normalizeAlgerianPhone(phoneQuery) : null;
  const tokenValid = Boolean(token && order.receiptToken && token === order.receiptToken);
  const phoneValid = Boolean(normalizedQueryPhone && normalizedQueryPhone === order.phone);

  if (!tokenValid && !phoneValid) {
    throw new AppError(
      'Please provide your phone number or confirmation token to view this order.',
      403,
      'ORDER_VERIFICATION_REQUIRED',
    );
  }

  res.json(toOrderDTO(order, false));
}

const confirmSatimSchema = z.object({
  orderId: z.string().trim().min(3),
  locale: z.enum(['fr', 'ar']).optional().default('fr'),
});

export async function confirmSatimOrder(req: Request, res: Response): Promise<void> {
  const { orderId, locale } = confirmSatimSchema.parse(req.body);

  const order = await Order.findOne({ satimOrderId: orderId });
  if (!order) {
    throw new AppError('Order not found for SATIM transaction', 404, 'ORDER_NOT_FOUND');
  }

  const effectiveLocale = order.locale || locale;

  // Return persisted terminal state idempotently so repeat callbacks (browser -> app deep link) stay fast & reliable
  if (order.paymentStatus === 'paid' && order.satimReceipt?.orderId) {
    res.json({
      verified: true,
      paid: true,
      order: toOrderDTO(order, true),
      satimMessage:
        order.satimReceipt.respCodeDesc ||
        order.satimReceipt.actionCodeDescription ||
        (effectiveLocale === 'ar'
          ? 'تم قبول معاملتك بنجاح.'
          : 'Votre transaction a été acceptée.'),
    });
    return;
  }

  if (order.paymentStatus === 'failed' && order.orderStatus === 'cancelled' && order.satimReceipt?.orderId) {
    const isStatus3Rejection =
      order.satimReceipt.respCode === '00' &&
      order.satimReceipt.errorCode === '0' &&
      order.satimReceipt.orderStatus === 3;
    res.json({
      verified: true,
      paid: false,
      order: toOrderDTO(order, true),
      satimMessage: isStatus3Rejection
        ? 'Votre transaction a été rejetée / Your transaction was rejected / تم رفض معاملتك'
        : order.satimReceipt.respCodeDesc ||
          order.satimReceipt.actionCodeDescription ||
          (effectiveLocale === 'ar' ? 'تم رفض المعاملة.' : 'Votre transaction a été refusée.'),
    });
    return;
  }

  const verification = await satimProvider.confirmOrder(orderId, effectiveLocale);

  if (verification.paid) {
    if (order.paymentStatus !== 'paid') {
      order.paymentStatus = 'paid';
      if (order.orderStatus === 'pending') {
        order.orderStatus = 'confirmed';
      }
      order.satimReceipt = {
        ...verification.receipt,
        verifiedAt: new Date(),
      };
      order.statusHistory.push({
        status: order.orderStatus,
        note: `Paiement CIB/EDAHABIA confirmé (${verification.receipt.approvalCode || orderId})`,
        updatedAt: new Date(),
      });
      await order.save();
    }

    res.json({
      verified: true,
      paid: true,
      order: toOrderDTO(order, true),
      satimMessage: verification.satimMessage,
    });
    return;
  }

  // Payment was declined/failed/cancelled — atomically transition to cancelled once and restore stock
  if (order.paymentStatus !== 'paid') {
    const cancelledOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        paymentStatus: { $ne: 'paid' },
        orderStatus: { $ne: 'cancelled' },
      },
      {
        $set: {
          paymentStatus: 'failed',
          orderStatus: 'cancelled',
          satimReceipt: {
            ...verification.receipt,
            verifiedAt: new Date(),
          },
        },
        $push: {
          statusHistory: {
            status: 'cancelled',
            note: `Paiement CIB/EDAHABIA refusé/annulé : ${verification.satimMessage}`,
            updatedAt: new Date(),
          },
        },
      },
      { new: true },
    );

    if (cancelledOrder) {
      await restoreStockReservations(
        cancelledOrder.items.map((item) => ({
          productId: String(item.product),
          variantName: item.variantName,
          quantity: item.quantity,
        })),
      );

      res.json({
        verified: true,
        paid: false,
        order: toOrderDTO(cancelledOrder, true),
        satimMessage: verification.satimMessage,
      });
      return;
    }
  }

  res.json({
    verified: true,
    paid: order.paymentStatus === 'paid',
    order: toOrderDTO(order, true),
    satimMessage: verification.satimMessage,
  });
}

export async function downloadSatimReceiptPdf(req: Request, res: Response): Promise<void> {
  const orderId = String(req.params.orderId || '').trim();
  const order = await Order.findOne({ satimOrderId: orderId }).lean();
  if (!order) {
    throw new AppError('Order not found for SATIM transaction', 404, 'ORDER_NOT_FOUND');
  }

  const settings = await getOrInitStoreSettings();
  const pdfBuffer = await generateSatimReceiptPdf(order, settings);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="recu-${order.orderNumber}.pdf"`);
  res.send(pdfBuffer);
}

const emailReceiptSchema = z.object({
  orderId: z.string().trim().min(3),
  email: z.string().trim().email('Adresse e-mail invalide'),
  locale: z.enum(['fr', 'ar']).optional().default('fr'),
});

export async function emailSatimReceipt(req: Request, res: Response): Promise<void> {
  const { orderId, email, locale } = emailReceiptSchema.parse(req.body);
  const order = await Order.findOne({ satimOrderId: orderId }).lean();
  if (!order) {
    throw new AppError('Order not found for SATIM transaction', 404, 'ORDER_NOT_FOUND');
  }

  const settings = await getOrInitStoreSettings();
  const pdfBuffer = await generateSatimReceiptPdf(order, settings);
  const effectiveLocale = order.locale || locale;

  await sendSatimReceiptPdfEmail({
    to: email,
    orderNumber: order.orderNumber,
    storeName: settings.storeNameFr || 'GSF Simou',
    pdfBuffer,
    locale: effectiveLocale,
  });

  res.json({
    sent: true,
    message:
      effectiveLocale === 'ar'
        ? `تم إرسال وصل الدفع بصيغة PDF إلى ${email}`
        : `Le reçu PDF a été envoyé avec succès à ${email}.`,
  });
}
