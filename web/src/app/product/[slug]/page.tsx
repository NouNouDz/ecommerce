'use client';

import {
  calculateDiscountPercent,
  formatDzd,
  pickLocalized,
  type ProductDTO,
} from '@store/shared';
import { Check, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { apiClient, resolveImageUrl } from '@/lib/api';

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || '';
  const { locale, t } = useLanguage();
  const { addItem } = useCart();

  const [product, setProduct] = useState<ProductDTO | null>(null);
  const [related, setRelated] = useState<ProductDTO[]>([]);
  const [selectedImage, setSelectedImage] = useState('');
  const [selectedVariant, setSelectedVariant] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setNotFound(false);

    apiClient
      .getProductBySlug(slug)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelated(res.related);
        setSelectedImage(res.product.images[0] || '');
        const firstInStock =
          res.product.variants.find((v) => v.stock > 0) || res.product.variants[0];
        setSelectedVariant(firstInStock?.name);
        setQuantity(1);
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-square animate-pulse rounded-3xl bg-[#F5F5F7]" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 animate-pulse rounded-xl bg-[#F5F5F7]" />
            <div className="h-6 w-1/3 animate-pulse rounded-xl bg-[#F5F5F7]" />
            <div className="h-32 animate-pulse rounded-xl bg-[#F5F5F7]" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">{t.shop.emptyTitle}</h1>
        <Link
          href="/shop"
          className="mt-4 inline-flex rounded-full bg-[#1D1D1F] px-6 py-2.5 text-sm font-medium text-white"
        >
          {t.cart.browseShop}
        </Link>
      </div>
    );
  }

  const title = pickLocalized(product.nameFr, product.nameAr, locale);
  const shortDesc = pickLocalized(product.shortDescriptionFr, product.shortDescriptionAr, locale);
  const fullDesc = pickLocalized(product.descriptionFr, product.descriptionAr, locale);
  const specs = locale === 'ar' && product.specsAr.length > 0 ? product.specsAr : product.specsFr;
  const deliveryText =
    pickLocalized(product.deliveryNoteFr, product.deliveryNoteAr, locale) ||
    t.product.defaultDeliveryNote;
  const warrantyText =
    pickLocalized(product.warrantyFr, product.warrantyAr, locale) ||
    t.product.defaultWarrantyNote;

  const currentVariant = product.variants.find((v) => v.name === selectedVariant);
  const availableStock = currentVariant ? currentVariant.stock : product.totalStock;
  const discount = calculateDiscountPercent(product.priceDzd, product.compareAtPriceDzd);
  const activeImage = currentVariant?.image || selectedImage || product.images[0] || '';

  const handleAdd = () => {
    if (availableStock <= 0) return;
    addItem(product, quantity, currentVariant?.name);
    setAdded(true);
    setTimeout(() => setAdded(false), 2200);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[#6E6E73]">
        <Link href="/" className="hover:text-[#1D1D1F]">{t.nav.home}</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-[#1D1D1F]">{t.nav.shop}</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link href={`/shop?category=${product.category.slug}`} className="hover:text-[#1D1D1F]">
              {pickLocalized(product.category.nameFr, product.category.nameAr, locale)}
            </Link>
          </>
        )}
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="overflow-hidden rounded-3xl border border-[#E5E5E7] bg-[#F5F5F7]">
            <img
              src={resolveImageUrl(activeImage)}
              alt={title}
              className="aspect-square w-full object-contain p-8"
            />
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-2xl border bg-[#F5F5F7] p-1.5 ${
                    activeImage === img ? 'border-[#0071E3] ring-2 ring-[#0071E3]/20' : 'border-[#E5E5E7]'
                  }`}
                >
                  <img
                    src={resolveImageUrl(img)}
                    alt={`${title} ${idx + 1}`}
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Purchase */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            {product.brand && (
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0071E3]">
                {product.brand.name}
              </span>
            )}
            <h1 className="mt-1 text-2xl sm:text-4xl font-bold tracking-tight text-[#1D1D1F]">
              {title}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-[#6E6E73]">{shortDesc}</p>
          </div>

          <div className="flex flex-wrap items-baseline gap-3 border-y border-[#E5E5E7] py-4">
            <span className="text-2xl sm:text-3xl font-bold text-[#1D1D1F]">
              {formatDzd(product.priceDzd, locale)}
            </span>
            {product.compareAtPriceDzd && product.compareAtPriceDzd > product.priceDzd && (
              <>
                <span className="text-base text-[#6E6E73] line-through">
                  {formatDzd(product.compareAtPriceDzd, locale)}
                </span>
                {discount && (
                  <span className="rounded-full bg-[#1D1D1F] px-2.5 py-0.5 text-xs font-semibold text-white">
                    -{discount}%
                  </span>
                )}
              </>
            )}
          </div>

          {/* Stock badge */}
          <div className="flex items-center gap-2 text-sm font-medium">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                availableStock > 5
                  ? 'bg-emerald-500'
                  : availableStock > 0
                    ? 'bg-amber-500'
                    : 'bg-red-500'
              }`}
            />
            <span>
              {availableStock <= 0
                ? t.product.outOfStock
                : availableStock <= 5
                  ? `${t.product.lowStock} (${availableStock} ${t.product.unitsAvailable})`
                  : `${t.product.inStock} (${availableStock} ${t.product.unitsAvailable})`}
            </span>
          </div>

          {/* Color Variants */}
          {product.variants.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-sm font-medium text-[#1D1D1F]">
                {t.product.color}: <span className="text-[#6E6E73]">{currentVariant?.name}</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((variant) => {
                  const active = variant.name === currentVariant?.name;
                  return (
                    <button
                      key={variant.sku}
                      type="button"
                      onClick={() => {
                        setSelectedVariant(variant.name);
                        setQuantity(1);
                      }}
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                        active
                          ? 'border-[#1D1D1F] bg-[#1D1D1F] text-white'
                          : 'border-[#E5E5E7] bg-white text-[#1D1D1F] hover:border-[#1D1D1F]/40'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/15"
                        style={{ backgroundColor: variant.colorHex }}
                      />
                      <span>{variant.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity + Add to cart */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex h-12 items-center rounded-full border border-[#E5E5E7] bg-[#F5F5F7] px-2">
              <button
                type="button"
                disabled={quantity <= 1 || availableStock <= 0}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                disabled={quantity >= availableStock || availableStock <= 0}
                onClick={() => setQuantity((q) => Math.min(availableStock, q + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={availableStock <= 0}
              onClick={handleAdd}
              className={`flex-1 min-w-[200px] inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition-all ${
                availableStock <= 0
                  ? 'cursor-not-allowed bg-[#E5E5E7] text-[#6E6E73]'
                  : added
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#0071E3] text-white hover:bg-[#0077ED]'
              }`}
            >
              {added ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
              <span>{added ? t.product.addedToCart : t.product.addToCart}</span>
            </button>

            {added && (
              <Link
                href="/cart"
                className="inline-flex h-12 items-center rounded-full border border-[#1D1D1F] px-5 text-sm font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7]"
              >
                {t.product.viewCart}
              </Link>
            )}
          </div>

          {/* Delivery & Warranty Cards */}
          <div className="grid gap-3 sm:grid-cols-2 pt-2">
            <div className="rounded-2xl border border-[#E5E5E7] bg-[#FAFAFA] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D1D1F]">
                <Truck className="h-4 w-4 text-[#0071E3]" />
                <span>{t.product.deliveryInfo}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6E6E73]">{deliveryText}</p>
            </div>
            <div className="rounded-2xl border border-[#E5E5E7] bg-[#FAFAFA] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1D1D1F]">
                <ShieldCheck className="h-4 w-4 text-[#0071E3]" />
                <span>{t.product.warrantyInfo}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6E6E73]">{warrantyText}</p>
            </div>
          </div>

          {/* Description & Specs */}
          <div className="space-y-4 pt-4">
            <div>
              <h2 className="text-base font-semibold text-[#1D1D1F]">{t.product.description}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#6E6E73] whitespace-pre-line">
                {fullDesc}
              </p>
            </div>

            {specs.length > 0 && (
              <div>
                <h2 className="text-base font-semibold text-[#1D1D1F] mb-2">{t.product.specs}</h2>
                <div className="overflow-hidden rounded-2xl border border-[#E5E5E7]">
                  {specs.map((spec, idx) => (
                    <div
                      key={`${spec.label}-${idx}`}
                      className="grid grid-cols-3 gap-3 border-b border-[#E5E5E7] px-4 py-2.5 text-sm last:border-b-0 odd:bg-[#FAFAFA]"
                    >
                      <span className="font-medium text-[#6E6E73]">{spec.label}</span>
                      <span className="col-span-2 text-[#1D1D1F]">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-16 border-t border-[#E5E5E7] pt-12">
          <h2 className="mb-6 text-xl font-bold text-[#1D1D1F]">{t.product.relatedProducts}</h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
