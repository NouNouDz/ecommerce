'use client';

import {
  pickLocalized,
  type CategoryDTO,
  type ProductDTO,
} from '@store/shared';
import {
  ArrowLeft,
  ArrowRight,
  Headphones,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
} from 'lucide-react';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { useLanguage } from '@/context/LanguageContext';
import { useStoreConfig } from '@/context/StoreConfigContext';
import { apiClient, resolveImageUrl } from '@/lib/api';

function SectionHeader({
  title,
  href,
  viewAllLabel,
  dir,
}: {
  title: string;
  href?: string;
  viewAllLabel: string;
  dir: 'ltr' | 'rtl';
}) {
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight;
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1D1D1F]">{title}</h2>
      {href && (
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0071E3] hover:underline shrink-0"
        >
          <span>{viewAllLabel}</span>
          <Arrow className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

export default function HomePage() {
  const { locale, dir, t } = useLanguage();
  const config = useStoreConfig();

  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [featuredSmartphones, setFeaturedSmartphones] = useState<ProductDTO[]>([]);
  const [accessories, setAccessories] = useState<ProductDTO[]>([]);
  const [newArrivals, setNewArrivals] = useState<ProductDTO[]>([]);
  const [promotions, setPromotions] = useState<ProductDTO[]>([]);
  const [bestSellers, setBestSellers] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.getCategories(),
      apiClient.getProducts({ category: 'smartphones', limit: 4 }),
      apiClient.getProducts({ limit: 8, sort: 'newest' }),
      apiClient.getProducts({ newArrival: true, limit: 4 }),
      apiClient.getProducts({ onSale: true, limit: 4 }),
      apiClient.getProducts({ bestSeller: true, limit: 4 }),
    ])
      .then(([cats, phones, allNewest, fresh, promos, best]) => {
        if (!active) return;
        setCategories(cats);
        setFeaturedSmartphones(phones.items);
        setAccessories(
          allNewest.items
            .filter((p) => p.category?.slug !== 'smartphones' && p.category?.slug !== 'tablets')
            .slice(0, 4),
        );
        setNewArrivals(fresh.items);
        setPromotions(promos.items);
        setBestSellers(best.items);
      })
      .catch((err) => console.error('Failed to load homepage data', err))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  return (
    <div className="bg-white">
      {/* Hero Banner */}
      <section className="border-b border-[#E5E5E7] bg-[#F5F5F7]">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
          <div className="lg:col-span-6 space-y-6 animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E5E5E7] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1D1D1F]">
              <Sparkles className="h-3.5 w-3.5 text-[#0071E3]" />
              {t.hero.eyebrow}
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-[#1D1D1F]">
              {t.hero.title}
            </h1>
            <p className="max-w-xl text-base sm:text-lg leading-relaxed text-[#6E6E73]">
              {t.hero.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-[#1D1D1F] px-6 py-3 text-sm font-semibold text-white transition-all hover:bg-black hover:shadow-md"
              >
                <span>{t.hero.ctaPrimary}</span>
                <Arrow className="h-4 w-4" />
              </Link>
              <Link
                href="/shop?category=smartphones"
                className="inline-flex items-center gap-2 rounded-full border border-[#D2D2D7] bg-white px-6 py-3 text-sm font-semibold text-[#1D1D1F] transition-colors hover:bg-[#FAFAFA]"
              >
                <Smartphone className="h-4 w-4 text-[#0071E3]" />
                <span>{t.hero.ctaSecondary}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl bg-white shadow-sm border border-[#E5E5E7]">
              <img
                src={resolveImageUrl('/uploads/catalog/hero-banner.jpg')}
                alt={t.hero.title}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Product Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1D1D1F]">
            {t.sections.categories}
          </h2>
          <p className="mt-1 text-sm text-[#6E6E73]">{t.sections.categoriesSub}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/shop?category=${cat.slug}`}
              className="group flex flex-col items-center rounded-2xl border border-[#E5E5E7] bg-white p-3.5 text-center transition-all hover:border-[#1D1D1F]/30 hover:bg-[#F5F5F7]"
            >
              <div className="mb-2.5 flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-[#F5F5F7] group-hover:bg-white transition-colors">
                {cat.image ? (
                  <img
                    src={resolveImageUrl(cat.image)}
                    alt={pickLocalized(cat.nameFr, cat.nameAr, locale)}
                    className="h-14 w-14 object-contain transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <Headphones className="h-6 w-6 text-[#6E6E73]" />
                )}
              </div>
              <span className="text-xs sm:text-sm font-medium text-[#1D1D1F]">
                {pickLocalized(cat.nameFr, cat.nameAr, locale)}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Smartphones */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <SectionHeader
          title={t.sections.featuredSmartphones}
          href="/shop?category=smartphones"
          viewAllLabel={t.sections.viewAll}
          dir={dir}
        />
        {loading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-80 animate-pulse rounded-2xl bg-[#F5F5F7]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {featuredSmartphones.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Promotional Banner */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 rounded-3xl bg-[#1D1D1F] px-6 py-8 sm:px-10 sm:py-10 text-white">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
              {t.sections.promotions}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              {t.sections.promoBannerTitle}
            </h2>
            <p className="text-sm sm:text-base text-white/75">
              {t.sections.promoBannerSub}
            </p>
          </div>
          <Link
            href="/shop?onSale=true"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors"
          >
            <span>{t.sections.promoBannerCta}</span>
            <Arrow className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Accessories */}
      {accessories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <SectionHeader
            title={t.sections.accessories}
            href="/shop"
            viewAllLabel={t.sections.viewAll}
            dir={dir}
          />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {accessories.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="border-t border-[#E5E5E7] bg-[#FAFAFA] py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeader
              title={t.sections.newArrivals}
              href="/shop?sort=newest"
              viewAllLabel={t.sections.viewAll}
              dir={dir}
            />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {newArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Promotions Grid */}
      {promotions.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <SectionHeader
            title={t.sections.promotions}
            href="/shop?onSale=true"
            viewAllLabel={t.sections.viewAll}
            dir={dir}
          />
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {promotions.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <section className="border-t border-[#E5E5E7] py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeader
              title={t.sections.bestSellers}
              href="/shop?sort=bestseller"
              viewAllLabel={t.sections.viewAll}
              dir={dir}
            />
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trust & Contact Block */}
      <section className="border-t border-[#E5E5E7] bg-[#F5F5F7]/60 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-[#E5E5E7] bg-white p-6">
              <Smartphone className="h-6 w-6 text-[#0071E3]" />
              <h3 className="mt-3 text-base font-semibold">{t.sections.trust1Title}</h3>
              <p className="mt-1 text-sm text-[#6E6E73]">{t.sections.trust1Desc}</p>
            </div>
            <div className="rounded-2xl border border-[#E5E5E7] bg-white p-6">
              <Truck className="h-6 w-6 text-[#0071E3]" />
              <h3 className="mt-3 text-base font-semibold">{t.sections.trust2Title}</h3>
              <p className="mt-1 text-sm text-[#6E6E73]">{t.sections.trust2Desc}</p>
            </div>
            <div className="rounded-2xl border border-[#E5E5E7] bg-white p-6">
              <ShieldCheck className="h-6 w-6 text-[#0071E3]" />
              <h3 className="mt-3 text-base font-semibold">{t.sections.trust3Title}</h3>
              <p className="mt-1 text-sm text-[#6E6E73]">{t.sections.trust3Desc}</p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 rounded-3xl border border-[#E5E5E7] bg-white p-6 sm:p-8">
            <div>
              <h3 className="text-lg font-bold text-[#1D1D1F]">{t.sections.contactBlockTitle}</h3>
              <p className="mt-1 text-sm text-[#6E6E73]">{t.sections.contactBlockSub}</p>
              <div className="mt-4 flex flex-wrap gap-4 text-sm text-[#1D1D1F]">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-4 w-4 text-[#0071E3]" />
                  <span dir="ltr">{config.phone}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle className="h-4 w-4 text-[#0071E3]" />
                  <span dir="ltr">{config.whatsapp}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-4 w-4 text-[#0071E3]" />
                  <span>{config.email}</span>
                </span>
              </div>
            </div>
            <Link
              href="/contact"
              className="inline-flex shrink-0 items-center rounded-full border border-[#1D1D1F] px-5 py-2.5 text-sm font-semibold text-[#1D1D1F] hover:bg-[#1D1D1F] hover:text-white transition-colors"
            >
              {t.footer.contact}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
