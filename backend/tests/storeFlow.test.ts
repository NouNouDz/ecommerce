import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

process.env.NODE_ENV = 'test';
process.env.SATIM_ENABLED = 'false';
process.env.SATIM_API_URL = 'https://test2.satim.dz/payment/rest';
process.env.SATIM_USERNAME = 'SAT_TEST_USER';
process.env.SATIM_PASSWORD = 'SAT_TEST_PASS';
process.env.SATIM_RETURN_URL = 'http://localhost:3000/order/payment-return';
process.env.SATIM_FAIL_URL = 'http://localhost:3000/order/payment-failed';

import { createApp } from '../src/app';
import { connectDatabase, disconnectDatabase } from '../src/config/db';
import { DEFAULT_WILAYA_DELIVERY_FEES } from '../src/config/deliveryFees';
import * as captchaService from '../src/services/captchaService';
import {
  AdminUser,
  Brand,
  Category,
  Customer,
  DeliveryConfig,
  Order,
  Product,
  StoreSettings,
} from '../src/models';

const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/dz_electronics_store_test';

describe('E-Commerce Store End-to-End API Flow', () => {
  const app = createApp();
  let categoryId = '';
  let brandId = '';
  let productId = '';
  let productSlug = '';
  let adminToken = '';
  let createdOrderNumber = '';
  let createdOrderId = '';
  let createdReceiptToken = '';

  beforeAll(async () => {
    await connectDatabase(TEST_MONGO_URI);
    await Promise.all([
      AdminUser.deleteMany({}),
      Brand.deleteMany({}),
      Category.deleteMany({}),
      Customer.deleteMany({}),
      DeliveryConfig.deleteMany({}),
      Order.deleteMany({}),
      Product.deleteMany({}),
      StoreSettings.deleteMany({}),
    ]);

    await DeliveryConfig.insertMany(DEFAULT_WILAYA_DELIVERY_FEES);
    const passwordHash = await bcrypt.hash('TestAdmin123!', 10);
    await AdminUser.create({
      name: 'Test Admin',
      email: 'admin@test.dz',
      passwordHash,
      role: 'admin',
      isActive: true,
    });

    const cat = await Category.create({
      nameFr: 'Smartphones',
      nameAr: 'الهواتف الذكية',
      slug: 'smartphones',
      sortOrder: 1,
      isActive: true,
    });
    categoryId = String(cat._id);

    const brand = await Brand.create({
      name: 'Samsung',
      slug: 'samsung',
      isActive: true,
    });
    brandId = String(brand._id);

    const prod = await Product.create({
      nameFr: 'Samsung Galaxy Test Phone',
      nameAr: 'سامسونج جالاكسي تجريبي',
      slug: 'samsung-galaxy-test-phone',
      brand: brand._id,
      category: cat._id,
      priceDzd: 85000,
      compareAtPriceDzd: 92000,
      shortDescriptionFr: 'Smartphone physique de test',
      shortDescriptionAr: 'هاتف ذكي تجريبي',
      descriptionFr: 'Description détaillée du smartphone physique de test.',
      descriptionAr: 'وصف تفصيلي للهاتف الذكي التجريبي.',
      specsFr: [{ label: 'Écran', value: '6.5" AMOLED' }],
      specsAr: [{ label: 'الشاشة', value: '6.5 بوصة AMOLED' }],
      images: ['/uploads/catalog/galaxy-ultra.jpg'],
      variants: [
        { name: 'Noir', colorHex: '#1D1D1F', sku: 'TEST-BLK', stock: 3 },
        { name: 'Argent', colorHex: '#C0C0C0', sku: 'TEST-SLV', stock: 1 },
      ],
      totalStock: 4,
      isFeatured: true,
      isNewArrival: true,
      isBestSeller: true,
      isActive: true,
    });
    productId = String(prod._id);
    productSlug = prod.slug;
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await disconnectDatabase();
  });

  it('returns store config with COD enabled and SATIM safely disabled', async () => {
    const res = await request(app).get('/api/store/config');
    expect(res.status).toBe(200);
    expect(res.body.paymentMethods.cod.enabled).toBe(true);
    expect(res.body.paymentMethods.satim.enabled).toBe(false);
  });

  it('returns 58 Algerian Wilayas with bilingual names, fees, and communes', async () => {
    const res = await request(app).get('/api/delivery/wilayas');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBe(58);
    const algiers = res.body.find((w: any) => w.wilayaCode === '16');
    expect(algiers).toBeDefined();
    expect(algiers.feeDzd).toBe(400);
    expect(algiers.communes.length).toBeGreaterThan(20);
  });

  it('lists and searches physical products and loads product detail by slug', async () => {
    const listRes = await request(app).get('/api/products?category=smartphones&q=Galaxy');
    expect(listRes.status).toBe(200);
    expect(listRes.body.total).toBe(1);
    expect(listRes.body.items[0].slug).toBe(productSlug);

    const detailRes = await request(app).get(`/api/products/${productSlug}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.product.priceDzd).toBe(85000);
    expect(detailRes.body.product.variants).toHaveLength(2);
  });

  it('validates cart stock accurately', async () => {
    const okRes = await request(app)
      .post('/api/cart/validate')
      .send({ items: [{ productId, variantName: 'Noir', quantity: 2 }] });
    expect(okRes.status).toBe(200);
    expect(okRes.body.valid).toBe(true);
    expect(okRes.body.subtotalDzd).toBe(170000);

    const overRes = await request(app)
      .post('/api/cart/validate')
      .send({ items: [{ productId, variantName: 'Noir', quantity: 5 }] });
    expect(overRes.status).toBe(200);
    expect(overRes.body.valid).toBe(false);
    expect(overRes.body.issues[0].code).toBe('insufficient_stock');
  });

  it('rejects invalid Algerian phone, mismatched commune, and unapproved SATIM checkout', async () => {
    const badPhone = await request(app).post('/api/orders').send({
      customerName: 'Amine Test',
      phone: '0123456789',
      wilayaCode: '16',
      commune: 'Alger Centre',
      address: 'Rue Didouche Mourad 12',
      paymentMethod: 'cod',
      items: [{ productId, variantName: 'Noir', quantity: 1 }],
    });
    expect(badPhone.status).toBe(400);
    expect(badPhone.body.code).toBe('INVALID_PHONE');

    const badCommune = await request(app).post('/api/orders').send({
      customerName: 'Amine Test',
      phone: '0550123456',
      wilayaCode: '16',
      commune: 'Oran',
      address: 'Rue Didouche Mourad 12',
      paymentMethod: 'cod',
      items: [{ productId, variantName: 'Noir', quantity: 1 }],
    });
    expect(badCommune.status).toBe(400);
    expect(badCommune.body.code).toBe('INVALID_COMMUNE');

    const satimBlocked = await request(app).post('/api/orders').send({
      customerName: 'Amine Test',
      phone: '0550123456',
      wilayaCode: '16',
      commune: 'Alger Centre',
      address: 'Rue Didouche Mourad 12',
      paymentMethod: 'satim',
      items: [{ productId, variantName: 'Noir', quantity: 1 }],
    });
    expect(satimBlocked.status).toBe(400);
    expect(satimBlocked.body.code).toBe('SATIM_NOT_ENABLED');
  });

  it('creates COD order, normalizes +213 phone, decrements stock, and verifies lookup privacy', async () => {
    const orderRes = await request(app).post('/api/orders').send({
      customerName: 'Karim Mansouri',
      phone: '0550 44 55 66',
      wilayaCode: '16',
      commune: 'Alger Centre',
      address: '15 Rue Larbi Ben Mhidi',
      deliveryInstructions: 'Appeler avant passage',
      paymentMethod: 'cod',
      items: [{ productId, variantName: 'Noir', quantity: 2 }],
    });

    expect(orderRes.status).toBe(201);
    expect(orderRes.body.order.orderNumber).toMatch(/^[A-Z0-9]{10}$/);
    expect(orderRes.body.order.phone).toBe('+213550445566');
    expect(orderRes.body.order.subtotalDzd).toBe(170000);
    expect(orderRes.body.order.deliveryFeeDzd).toBe(400);
    expect(orderRes.body.order.totalDzd).toBe(170400);
    expect(orderRes.body.order.orderStatus).toBe('pending');
    expect(orderRes.body.order.receiptToken).toBeTruthy();

    createdOrderNumber = orderRes.body.order.orderNumber;
    createdOrderId = orderRes.body.order.id;
    createdReceiptToken = orderRes.body.order.receiptToken;

    // Verify stock dropped from 3 -> 1 for Noir variant
    const refreshed = await Product.findById(productId).lean();
    const noir = refreshed?.variants.find((v) => v.name === 'Noir');
    expect(noir?.stock).toBe(1);
    expect(refreshed?.totalStock).toBe(2);

    // Overselling check
    const oversellRes = await request(app).post('/api/orders').send({
      customerName: 'Autre Client',
      phone: '+213661223344',
      wilayaCode: '16',
      commune: 'Alger Centre',
      address: 'Rue Test 99',
      paymentMethod: 'cod',
      items: [{ productId, variantName: 'Noir', quantity: 2 }],
    });
    expect(oversellRes.status).toBe(409);
    expect(oversellRes.body.code).toBe('INSUFFICIENT_STOCK');

    // Privacy check on order lookup
    const unauthLookup = await request(app).get(`/api/orders/${createdOrderNumber}`);
    expect(unauthLookup.status).toBe(403);

    const tokenLookup = await request(app).get(
      `/api/orders/${createdOrderNumber}?token=${createdReceiptToken}`,
    );
    expect(tokenLookup.status).toBe(200);
    expect(tokenLookup.body.totalDzd).toBe(170400);

    const phoneLookup = await request(app).get(
      `/api/orders/${createdOrderNumber}?phone=0550445566`,
    );
    expect(phoneLookup.status).toBe(200);
  });

  it('protects admin routes, supports product CRUD, and restores stock on order cancellation', async () => {
    const unauth = await request(app).get('/api/admin/products');
    expect(unauth.status).toBe(401);

    const login = await request(app)
      .post('/api/admin/login')
      .send({ email: 'admin@test.dz', password: 'TestAdmin123!' });
    expect(login.status).toBe(200);
    adminToken = login.body.token;
    expect(adminToken).toBeTruthy();

    // Create product
    const createProd = await request(app)
      .post('/api/admin/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nameFr: 'Chargeur Test 30W',
        nameAr: 'شاحن تجريبي 30 واط',
        brandId,
        categoryId,
        priceDzd: 4500,
        shortDescriptionFr: 'Chargeur rapide compact USB-C',
        shortDescriptionAr: 'شاحن سريع مدمج',
        descriptionFr: 'Chargeur secteur physique USB-C Power Delivery.',
        descriptionAr: 'شاحن كهربائي سريع بقدرة 30 واط.',
        images: ['/uploads/catalog/gan-charger.jpg'],
        totalStock: 10,
      });
    expect(createProd.status).toBe(201);
    const createdProdId = createProd.body.id;

    // Update product price
    const updateProd = await request(app)
      .put(`/api/admin/products/${createdProdId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ priceDzd: 4200, totalStock: 12 });
    expect(updateProd.status).toBe(200);
    expect(updateProd.body.priceDzd).toBe(4200);

    // Delete created product
    const delProd = await request(app)
      .delete(`/api/admin/products/${createdProdId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delProd.status).toBe(200);

    // Update order status to confirmed, then cancelled -> verify stock restored from 1 -> 3!
    const confirmOrd = await request(app)
      .patch(`/api/admin/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ orderStatus: 'confirmed' });
    expect(confirmOrd.status).toBe(200);
    expect(confirmOrd.body.orderStatus).toBe('confirmed');

    const cancelOrd = await request(app)
      .patch(`/api/admin/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ orderStatus: 'cancelled' });
    expect(cancelOrd.status).toBe(200);
    expect(cancelOrd.body.orderStatus).toBe('cancelled');

    const restoredProd = await Product.findById(productId).lean();
    const restoredNoir = restoredProd?.variants.find((v) => v.name === 'Noir');
    expect(restoredNoir?.stock).toBe(3);
  });

  it('registers and confirms a SATIM payment transaction, generates PDF receipt, and handles rejection cases', async () => {
    process.env.SATIM_ENABLED = 'true';
    const originalFetch = globalThis.fetch;
    const captchaSpy = vi
      .spyOn(captchaService, 'verifyCaptchaToken')
      .mockImplementation((token, answer) => token === 'valid-tok' && answer === 'ABCDE');

    try {
      // 0. Enforces terms acceptance and CAPTCHA on SATIM checkout
      const noTerms = await request(app).post('/api/orders').send({
        customerName: 'Nadia Cherif',
        phone: '0550778899',
        wilayaCode: '16',
        commune: 'Alger Centre',
        address: '20 Rue Didouche Mourad',
        paymentMethod: 'satim',
        acceptedTerms: false,
        captchaToken: 'valid-tok',
        captchaAnswer: 'ABCDE',
        items: [{ productId, variantName: 'Noir', quantity: 1 }],
      });
      expect(noTerms.status).toBe(400);
      expect(noTerms.body.code).toBe('TERMS_NOT_ACCEPTED');

      const badCaptcha = await request(app).post('/api/orders').send({
        customerName: 'Nadia Cherif',
        phone: '0550778899',
        wilayaCode: '16',
        commune: 'Alger Centre',
        address: '20 Rue Didouche Mourad',
        paymentMethod: 'satim',
        source: 'mobile',
        acceptedTerms: true,
        captchaToken: 'valid-tok',
        captchaAnswer: 'WRONG',
        items: [{ productId, variantName: 'Noir', quantity: 1 }],
      });
      expect(badCaptcha.status).toBe(400);
      expect(badCaptcha.body.code).toBe('INVALID_CAPTCHA');

      // 1. Approved SATIM payment lifecycle (respCode=00, ErrorCode=0, OrderStatus=2)
      globalThis.fetch = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
        const target = String(url);
        if (target.endsWith('/register.do')) {
          const bodyStr = String(init?.body || '');
          const sentParams = new URLSearchParams(bodyStr);
          const sentOrderNumber = sentParams.get('orderNumber') || '';
          const sentJsonParams = JSON.parse(sentParams.get('jsonParams') || '{}') as Record<string, string>;
          expect(sentOrderNumber).toMatch(/^[A-Z0-9]{1,10}$/);
          expect(sentJsonParams.udf1).toMatch(/^[A-Z0-9]{1,10}$/);
          expect(bodyStr).toContain('currency=012');
          expect(bodyStr).toContain('amount=8540000');
          return new Response(
            JSON.stringify({
              errorCode: '0',
              orderId: 'SATIM-TX-APPROVED-1',
              formUrl: 'https://test2.satim.dz/payment/merchants/test/payment_fr.html?mdOrder=SATIM-TX-APPROVED-1',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            ErrorCode: '0',
            OrderStatus: 2,
            actionCode: 0,
            approvalCode: '991234',
            Pan: '6280********1234',
            depositAmount: 8540000,
            params: { respCode: '00', respCode_desc: 'Votre paiement a été accepté' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }) as typeof fetch;

      const satimOrder = await request(app).post('/api/orders').send({
        customerName: 'Nadia Cherif',
        phone: '0550778899',
        wilayaCode: '16',
        commune: 'Alger Centre',
        address: '20 Rue Didouche Mourad',
        paymentMethod: 'satim',
        locale: 'fr',
        acceptedTerms: true,
        captchaToken: 'valid-tok',
        captchaAnswer: 'ABCDE',
        items: [{ productId, variantName: 'Noir', quantity: 1 }],
      });
      expect(satimOrder.status).toBe(201);
      expect(satimOrder.body.order.orderNumber).toMatch(/^[A-Z0-9]{1,10}$/);
      expect(satimOrder.body.order.source).toBe('web');
      expect(satimOrder.body.redirectUrl).toContain('SATIM-TX-APPROVED-1');

      const confirmRes = await request(app)
        .post('/api/orders/satim/confirm')
        .send({ orderId: 'SATIM-TX-APPROVED-1' });
      expect(confirmRes.status).toBe(200);
      expect(confirmRes.body.paid).toBe(true);
      expect(confirmRes.body.order.paymentStatus).toBe('paid');
      expect(confirmRes.body.order.orderStatus).toBe('confirmed');
      expect(confirmRes.body.order.satimReceipt.approvalCode).toBe('991234');
      expect(confirmRes.body.order.satimReceipt.pan).toBeUndefined();
      expect(confirmRes.body.satimMessage).toBe('Votre paiement a été accepté');

      // Repeat confirmation (browser callback -> app deep link) returns saved confirmed order cleanly
      const repeatConfirmRes = await request(app)
        .post('/api/orders/satim/confirm')
        .send({ orderId: 'SATIM-TX-APPROVED-1' });
      expect(repeatConfirmRes.status).toBe(200);
      expect(repeatConfirmRes.body.paid).toBe(true);
      expect(repeatConfirmRes.body.order.orderNumber).toBe(satimOrder.body.order.orderNumber);

      // PDF download returns valid PDF binary
      const pdfRes = await request(app).get('/api/orders/satim/receipt/SATIM-TX-APPROVED-1/pdf');
      expect(pdfRes.status).toBe(200);
      expect(pdfRes.headers['content-type']).toContain('application/pdf');
      expect(Buffer.from(pdfRes.body).toString('utf8', 0, 4)).toBe('%PDF');

      // Email PDF returns honest 503 if SMTP not configured
      const emailRes = await request(app)
        .post('/api/orders/satim/email-receipt')
        .send({ orderId: 'SATIM-TX-APPROVED-1', email: 'client@example.dz' });
      expect(emailRes.status).toBe(503);
      expect(emailRes.body.code).toBe('SMTP_NOT_CONFIGURED');

      // 2. Rejected SATIM OrderStatus=3 rule -> exact multilingual message + stock restored
      globalThis.fetch = vi.fn(async (url: RequestInfo | URL) => {
        const target = String(url);
        if (target.endsWith('/register.do')) {
          return new Response(
            JSON.stringify({
              errorCode: '0',
              orderId: 'SATIM-TX-REJECTED-3',
              formUrl: 'https://test2.satim.dz/payment/merchants/test/payment_fr.html?mdOrder=SATIM-TX-REJECTED-3',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            ErrorCode: '0',
            OrderStatus: 3,
            params: { respCode: '00' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }) as typeof fetch;

      const rejected3Init = await request(app).post('/api/orders').send({
        customerName: 'Yacine Brahimi',
        phone: '0661112233',
        wilayaCode: '16',
        commune: 'Alger Centre',
        address: '5 Avenue Pasteur',
        paymentMethod: 'satim',
        source: 'mobile',
        acceptedTerms: true,
        captchaToken: 'valid-tok',
        captchaAnswer: 'ABCDE',
        items: [{ productId, variantName: 'Argent', quantity: 1 }],
      });
      expect(rejected3Init.status).toBe(201);

      const rejected3Confirm = await request(app)
        .post('/api/orders/satim/confirm')
        .send({ orderId: 'SATIM-TX-REJECTED-3' });
      expect(rejected3Confirm.status).toBe(200);
      expect(rejected3Confirm.body.paid).toBe(false);
      expect(rejected3Confirm.body.order.source).toBe('mobile');
      expect(rejected3Confirm.body.satimMessage).toBe(
        'Votre transaction a été rejetée / Your transaction was rejected / تم رفض معاملتك',
      );

      // 3. Rejected SATIM fallback rule: empty respCode_desc -> actionCodeDescription
      globalThis.fetch = vi.fn(async (url: RequestInfo | URL) => {
        const target = String(url);
        if (target.endsWith('/register.do')) {
          return new Response(
            JSON.stringify({
              errorCode: '0',
              orderId: 'SATIM-TX-FALLBACK-4',
              formUrl: 'https://test2.satim.dz/payment/merchants/test/payment_fr.html?mdOrder=SATIM-TX-FALLBACK-4',
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            ErrorCode: '0',
            OrderStatus: 6,
            actionCode: 116,
            actionCodeDescription: 'Solde insuffisant',
            params: { respCode: '51', respCode_desc: '' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }) as typeof fetch;

      const fallbackInit = await request(app).post('/api/orders').send({
        customerName: 'Samir Khelifi',
        phone: '0770123456',
        wilayaCode: '16',
        commune: 'Alger Centre',
        address: '12 Rue Tripoli',
        paymentMethod: 'satim',
        source: 'mobile',
        acceptedTerms: true,
        captchaToken: 'valid-tok',
        captchaAnswer: 'ABCDE',
        items: [{ productId, variantName: 'Argent', quantity: 1 }],
      });
      expect(fallbackInit.status).toBe(201);

      const fallbackConfirm = await request(app)
        .post('/api/orders/satim/confirm')
        .send({ orderId: 'SATIM-TX-FALLBACK-4' });
      expect(fallbackConfirm.status).toBe(200);
      expect(fallbackConfirm.body.paid).toBe(false);
      expect(fallbackConfirm.body.satimMessage).toBe('Solde insuffisant');

      const prodAfterDecline = await Product.findById(productId).lean();
      const argent = prodAfterDecline?.variants.find((v) => v.name === 'Argent');
      expect(argent?.stock).toBe(1);

      // Also verify /api/captcha generates a genuine PNG challenge
      const capRes = await request(app).get('/api/captcha');
      expect(capRes.status).toBe(200);
      expect(capRes.body.token).toBeTruthy();
      expect(capRes.body.imageDataUri).toMatch(/^data:image\/png;base64,/);
    } finally {
      captchaSpy.mockRestore();
      globalThis.fetch = originalFetch;
      process.env.SATIM_ENABLED = 'false';
    }
  });
});
