'use client';

import {
  pickLocalized,
  type BrandDTO,
  type CategoryDTO,
  type ProductDTO,
} from '@store/shared';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useState } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { useLanguage } from '@/context/LanguageContext';
import { apiClient } from '@/lib/api';

function ShopContent() {
  const { locale, t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [brands, setBrands] = useState<BrandDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const onSale = searchParams.get('onSale') === 'true';
  const sort = (searchParams.get('sort') || 'newest') as
    | 'newest'
    | 'price_asc'
    | 'price_desc'
    | 'bestseller';
  const page = Math.max(1, Number(searchParams.get('page') || 1));

  const [searchInput, setSearchInput] = useState(q);
  const [minPriceInput, setMinPriceInput] = useState(minPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(maxPrice);

  useEffect(() => {
    setSearchInput(q);
    setMinPriceInput(minPrice);
    setMaxPriceInput(maxPrice);
  }, [q, minPrice, maxPrice]);

  useEffect(() => {
    Promise.all([apiClient.getCategories(), apiClient.getBrands()])
      .then(([cats, brs]) => {
        setCategories(cats);
        setBrands(brs);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiClient
      .getProducts({
        q: q || undefined,
        category: category || undefined,
        brand: brand || undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        onSale: onSale || undefined,
        sort,
        page,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.items);
        setTotal(res.total);
        setTotalPages(Math.max(1, res.totalPages));
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
        setTotal(0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, category, brand, minPrice, maxPrice, onSale, sort, page]);

  const updateParams = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (!v) next.delete(k);
      else next.set(k, v);
    }
    if (!('page' in patch)) {
      next.delete('page');
    }
    const qs = next.toString();
    router.push(qs ? `/shop?${qs}` : '/shop');
  };

  const handlePriceApply = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({
      minPrice: minPriceInput.trim() || null,
      maxPrice: maxPriceInput.trim() || null,
    });
  };

  const resetAll = () => {
    setSearchInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    router.push('/shop');
  };

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#6E6E73] mb-2">
          {t.shop.category}
        </label>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateParams({ category: null })}
            className={`w-full rounded-xl px-3 py-2 text-start text-sm transition-colors ${
              !category ? 'bg-[#1D1D1F] font-medium text-white' : 'text-[#1D1D1F] hover:bg-[#F5F5F7]'
            }`}
          >
            {t.shop.allCategories}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParams({ category: cat.slug })}
              className={`w-full rounded-xl px-3 py-2 text-start text-sm transition-colors ${
                category === cat.slug
                  ? 'bg-[#1D1D1F] font-medium text-white'
                  : 'text-[#1D1D1F] hover:bg-[#F5F5F7]'
              }`}
            >
              {pickLocalized(cat.nameFr, cat.nameAr, locale)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#6E6E73] mb-2">
          {t.shop.brand}
        </label>
        <select
          value={brand}
          onChange={(e) => updateParams({ brand: e.target.value || null })}
          className="h-10 w-full rounded-xl border border-[#E5E5E7] bg-white px-3 text-sm text-[#1D1D1F] focus:border-[#0071E3] focus:outline-none"
        >
          <option value="">{t.shop.allBrands}</option>
          {brands.map((b) => (
            <option key={b.id} value={b.slug}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <form onSubmit={handlePriceApply} className="space-y-2">
        <label className="block text-xs font-semibold uppercase tracking-wider text-[#6E6E73]">
          {t.shop.priceRange}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
            placeholder={t.shop.minPrice}
            className="h-10 rounded-xl border border-[#E5E5E7] px-3 text-sm focus:border-[#0071E3] focus:outline-none"
          />
          <input
            type="number"
            min="0"
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
            placeholder={t.shop.maxPrice}
            className="h-10 rounded-xl border border-[#E5E5E7] px-3 text-sm focus:border-[#0071E3] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="w-full rounded-xl border border-[#E5E5E7] bg-[#F5F5F7] py-2 text-xs font-semibold text-[#1D1D1F] hover:bg-[#E5E5E7]/70 transition-colors"
        >
          OK
        </button>
      </form>

      <label className="flex items-center gap-2.5 text-sm text-[#1D1D1F] cursor-pointer">
        <input
          type="checkbox"
          checked={onSale}
          onChange={(e) => updateParams({ onSale: e.target.checked ? 'true' : null })}
          className="h-4 w-4 rounded border-[#D2D2D7] accent-[#0071E3]"
        />
        <span>{t.shop.onlyPromos}</span>
      </label>

      <button
        type="button"
        onClick={resetAll}
        className="w-full rounded-xl border border-[#E5E5E7] py-2 text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F]"
      >
        {t.shop.resetFilters}
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 border-b border-[#E5E5E7] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F]">
            {t.shop.title}
          </h1>
          <p className="mt-1 text-sm text-[#6E6E73]">{t.shop.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParams({ q: searchInput.trim() || null });
            }}
            className="relative flex-1 sm:w-64 sm:flex-none"
          >
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E73]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              className="h-10 w-full rounded-full border border-[#E5E5E7] bg-[#F5F5F7] ps-9 pe-3 text-sm focus:border-[#0071E3] focus:bg-white focus:outline-none"
            />
          </form>

          <select
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            aria-label={t.shop.sortBy}
            className="h-10 rounded-full border border-[#E5E5E7] bg-white px-4 text-sm text-[#1D1D1F] focus:border-[#0071E3] focus:outline-none"
          >
            <option value="newest">{t.shop.sortNewest}</option>
            <option value="price_asc">{t.shop.sortPriceAsc}</option>
            <option value="price_desc">{t.shop.sortPriceDesc}</option>
            <option value="bestseller">{t.shop.sortBestSeller}</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E5E7] px-4 text-sm font-medium lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>{t.shop.filters}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 rounded-2xl border border-[#E5E5E7] bg-white p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[#1D1D1F]">
              <Filter className="h-4 w-4" />
              <span>{t.shop.filters}</span>
            </div>
            {filterPanel}
          </div>
        </aside>

        <div className="lg:col-span-9">
          <div className="mb-4 flex items-center justify-between text-xs text-[#6E6E73]">
            <span>
              {total} {t.shop.resultsCount}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-80 animate-pulse rounded-2xl bg-[#F5F5F7]" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-3xl border border-[#E5E5E7] bg-[#FAFAFA] p-12 text-center">
              <h2 className="text-lg font-semibold text-[#1D1D1F]">{t.shop.emptyTitle}</h2>
              <p className="mt-1 text-sm text-[#6E6E73]">{t.shop.emptyDesc}</p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-4 rounded-full bg-[#1D1D1F] px-5 py-2 text-sm font-medium text-white"
              >
                {t.shop.resetFilters}
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => updateParams({ page: String(page - 1) })}
                    className="rounded-full border border-[#E5E5E7] px-4 py-2 text-xs font-medium disabled:opacity-40"
                  >
                    {t.shop.prev}
                  </button>
                  <span className="px-3 text-xs font-medium text-[#6E6E73]">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => updateParams({ page: String(page + 1) })}
                    className="rounded-full border border-[#E5E5E7] px-4 py-2 text-xs font-medium disabled:opacity-40"
                  >
                    {t.shop.next}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/40 lg:hidden">
          <div className="h-full w-80 max-w-full overflow-y-auto bg-white p-5 shadow-xl">
            <div className="mb-5 flex items-center justify-between border-b border-[#E5E5E7] pb-3">
              <span className="font-semibold">{t.shop.filters}</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-full p-1 hover:bg-[#F5F5F7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8 text-sm text-[#6E6E73]">...</div>}>
      <ShopContent />
    </Suspense>
  );
}
