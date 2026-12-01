# Architecture Proposal — Physical Electronics E-Commerce Store (Algeria)

## 1. Overview & Design Principles

This system is a **simple, modular, production-oriented e-commerce platform** for selling **physical smartphones, phone accessories, and consumer electronics** in Algeria across **Web** and **Android**, backed by a single **Node.js + TypeScript + MongoDB** REST API.

Key architectural constraints:
- **Physical Goods Only**: Strictly smartphones, cases, screen protectors, chargers, cables, power banks, earphones, headphones, smartwatches, speakers, tablets, and physical accessories. Zero virtual credits, wallets, stored balances, or digital products.
- **Intentionally Simple**: No ERP, analytics bloat, supplier management, accounting, or POS. Only genuine storefront browsing, cart, checkout, order confirmation, and minimal product/order management.
- **Bilingual (FR + AR) with Full RTL**: Both Web and Android support French (`ltr`) and Arabic (`rtl`), formatted in **DZD**.
- **Algerian Market & SATIM Readiness**: 58 Wilayas + Communes, `+213` / local phone validation, configurable Wilaya delivery fees, Cash on Delivery (`cod`) active by default, modular SATIM payment provider disabled until official merchant approval, and complete customizable legal/policy pages without fabricated registration numbers.

---

## 2. Repository Structure

```text
ecommerce/
├── ARCHITECTURE.md            # System architecture & data/API design
├── package.json               # Root convenience scripts (dev, build, seed, test)
├── shared/                    # Pure TypeScript shared domain package (@store/shared)
│   ├── src/
│   │   ├── types/             # Product, Category, Brand, Order, Cart, Delivery, StoreConfig
│   │   ├── data/              # Bilingual 58 Wilayas + Communes dataset
│   │   ├── validation/        # Algerian phone validation, order input validation
│   │   ├── utils/             # DZD currency formatter, stock helpers, API helpers
│   │   └── i18n/              # Core shared labels (FR / AR) & order status translations
│   └── package.json
├── backend/                   # Express 5 + TypeScript + Mongoose REST API
│   ├── src/
│   │   ├── config/            # env, db, merchant defaults, delivery fees seed config
│   │   ├── models/            # Product, Category, Brand, Customer, Order, DeliveryConfig, AdminUser, StoreSettings
│   │   ├── middleware/        # auth (JWT), upload (Multer), validate (Zod), errorHandler
│   │   ├── services/
│   │   │   └── payment/       # Modular PaymentProvider interface (COD + gated SATIM adapter)
│   │   ├── controllers/       # Catalog, Cart validation, Checkout/Orders, Delivery, StoreSettings, Admin
│   │   ├── routes/            # Versioned/clean /api/* REST routes
│   │   ├── scripts/           # Database seed script (categories, brands, 58 delivery configs, physical catalog, admin)
│   │   └── app.ts / server.ts
│   ├── uploads/               # Product images (uploaded & studio product images)
│   └── tests/                 # Automated API & end-to-end checkout integration tests
├── web/                       # Next.js (App Router, TypeScript, Tailwind CSS) Web Storefront + Minimal Admin
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx               # Homepage (Hero, Categories, Featured, Accessories, New Arrivals, Promos, Best Sellers)
│   │   │   ├── shop/page.tsx          # Shop (Search, Category/Brand/Price filters, Sort, Pagination)
│   │   │   ├── product/[slug]/page.tsx# Product Detail (Gallery, Variants, Stock, Specs, Delivery & Warranty, Related)
│   │   │   ├── cart/page.tsx          # Cart (Stock validation, Totals, Delivery preview)
│   │   │   ├── checkout/page.tsx      # Checkout (Wilaya/Commune cascade, Phone validation, COD/SATIM)
│   │   │   ├── order/[orderNumber]/page.tsx # Order Confirmation
│   │   │   ├── about/ contact/ terms/ privacy/ delivery-policy/ return-policy/ faq/ legal/
│   │   │   └── admin/                 # Minimal JWT-protected Admin (Login, Products CRUD + Image Upload, Orders Status)
│   │   ├── components/                # Minimalist Apple-Store-inspired reusable UI components
│   │   ├── context/                   # Language (FR/AR + RTL) & Cart persistence
│   │   └── lib/                       # Typed API client & formatters
│   └── public/
├── mobile/                    # React Native + Expo (SDK 58, expo-router, TypeScript) Android App
│   ├── app/
│   │   ├── (tabs)/                    # Home, Shop/Categories, Search, Cart, Info
│   │   ├── product/[slug].tsx         # Native Product Details + Variants + Add to Cart
│   │   ├── checkout.tsx               # Native Checkout (Wilaya/Commune modal pickers, COD)
│   │   ├── order/[orderNumber].tsx    # Native Order Confirmation + Local Notification
│   │   └── legal/[slug].tsx           # Native Legal & Merchant Policy viewer
│   ├── src/
│   │   ├── components/                # Native ProductCard, CategoryPill, LanguageSwitch, etc.
│   │   ├── context/                   # Language (FR/AR + RTL), Cart (AsyncStorage), Store Settings
│   │   └── lib/                       # API client, Expo notifications helper, deep linking config
│   └── app.json                       # Android package config & deep link scheme (`algeriastore://`)
└── deploy/                    # Deployment configs (Docker Compose, Nginx HTTPS reverse proxy, PM2, EAS guide)
```

---

## 3. Database Schema (MongoDB + Mongoose)

1. **`categories`**: `{ nameFr, nameAr, slug, descriptionFr, descriptionAr, image, sortOrder, isActive }`
2. **`brands`**: `{ name, slug, logo, isActive }`
3. **`products`**:
   - `{ nameFr, nameAr, slug, brand (ref Brand), category (ref Category), priceDzd, compareAtPriceDzd?, shortDescriptionFr, shortDescriptionAr, descriptionFr, descriptionAr, specsFr: [{ label, value }], specsAr: [{ label, value }], images: [string], variants: [{ name, colorHex, sku, stock, image? }], totalStock, isFeatured, isNewArrival, isBestSeller, warrantyFr, warrantyAr, deliveryNoteFr, deliveryNoteAr, isActive }`
4. **`customers`**:
   - `{ fullName, phone, normalizedPhone (unique index), wilayaCode, commune, address, ordersCount, lastOrderAt }`
   - Lightweight contact/delivery record only — no stored balances or wallets.
5. **`orders`**:
   - `{ orderNumber (unique), customer (ref Customer), customerName, phone, wilayaCode, wilayaNameFr, wilayaNameAr, commune, address, deliveryInstructions?, items: [{ product, productNameFr, productNameAr, productSlug, productImage, variantName?, colorHex?, unitPriceDzd, quantity, lineTotalDzd }], subtotalDzd, deliveryFeeDzd, totalDzd, paymentMethod ('cod' | 'satim'), paymentStatus ('pending' | 'paid' | 'failed' | 'refunded'), orderStatus ('pending' | 'confirmed' | 'preparing' | 'shipped' | 'delivered' | 'cancelled'), satimOrderId?, statusHistory: [{ status, note?, updatedAt }], createdAt, updatedAt }`
6. **`deliveryconfigs`**:
   - `{ wilayaCode (unique), wilayaNameFr, wilayaNameAr, feeDzd, estimatedDaysMin, estimatedDaysMax, isActive }`
7. **`adminusers`**:
   - `{ name, email (unique), passwordHash, role: 'admin', isActive }`
8. **`storesettings`** (single editable config document):
   - Customizable merchant details (`storeNameFr`, `storeNameAr`, `taglineFr`, `taglineAr`, `phone`, `whatsapp`, `email`, `addressFr`, `addressAr`, `legalInfo`, `satimEnabled`). Uses explicit customizable placeholders by default—no fabricated legal registration numbers.

---

## 4. REST API Endpoints

### Public Storefront API (`/api`)
- `GET /api/health` — API + MongoDB readiness check
- `GET /api/store/config` — Public store settings, payment availability (`cod`, `satim` gated), contact & legal placeholders
- `GET /api/categories` — Active categories sorted
- `GET /api/brands` — Active brands
- `GET /api/products` — Query params: `q`, `category`, `brand`, `minPrice`, `maxPrice`, `featured`, `newArrival`, `bestSeller`, `onSale`, `sort` (`newest` | `price_asc` | `price_desc` | `bestseller`), `page`, `limit`
- `GET /api/products/:slug` — Product detail + related products in same category
- `GET /api/delivery/wilayas` — Active Wilayas with delivery fees & estimated windows + communes
- `POST /api/cart/validate` — Validates cart items, variant availability, stock counts, and fresh DZD prices from DB
- `POST /api/orders` — Validates customer fields, Algerian phone, Wilaya/Commune, delivery fee, atomically verifies & decrements product/variant stock, creates order (`CMD-YYYYMMDD-XXXX`), returns confirmation
- `GET /api/orders/:orderNumber?phone=...` — Order confirmation lookup (verified by phone or recent order token to avoid open enumeration)

### Protected Admin API (`/api/admin` — JWT Bearer Auth)
- `POST /api/admin/login` — Issues JWT token
- `GET /api/admin/me` — Verify active admin session
- `GET /api/admin/products` — List all products (including inactive / out-of-stock)
- `POST /api/admin/products` — Create product
- `PUT /api/admin/products/:id` — Update product (prices, stock, variants, descriptions, specs, flags)
- `DELETE /api/admin/products/:id` — Delete product
- `POST /api/admin/upload` — Multipart image upload (JPG/PNG/WebP, max 5MB)
- `GET /api/admin/orders` — List orders with status/search filters
- `PATCH /api/admin/orders/:id/status` — Update order status (`pending` → `confirmed` → `preparing` → `shipped` → `delivered` | `cancelled`, restoring stock when transitioning into `cancelled`)
- `PUT /api/admin/settings` — Update customizable merchant contact/legal details

---

## 5. UI / UX & Visual System

- **Theme**: Apple-Store-inspired pure `#FFFFFF` primary canvas, `#F5F5F7` product stages, `#1D1D1F` primary ink, `#6E6E73` secondary ink, `#E5E5E7` hairline dividers, `#0071E3` refined action blue & `#1D1D1F` crisp dark pill CTA.
- **Typography**: `Plus Jakarta Sans` (French LTR) and `IBM Plex Sans Arabic` (Arabic RTL).
- **Layout**: Generous breathing room, crisp 1:1 studio product frames, clean single-row sticky navigation, tactile color swatches, clear DZD pricing with strike-through promos, zero clutter.

---

## 6. Security & SATIM Compliance Design

- Strict Zod input validation on every endpoint; Express `helmet`, CORS allowlist, and rate-limiting on auth & order submission.
- Order totals and delivery fees are **always computed server-side** from MongoDB price snapshots and `DeliveryConfig`—never trusted from client payloads.
- Atomic conditional stock updates (`$inc` with `$gte` guard) prevent overselling concurrent checkouts.
- `PaymentProvider` abstraction isolates Cash on Delivery from `SatimPaymentProvider`; SATIM stays **disabled (`SATIM_ENABLED=false`)** until official merchant approval & credentials are configured, never mocking payment approval.
