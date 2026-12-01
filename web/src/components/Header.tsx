'use client';

import { formatDzd, pickLocalized, type ProductDTO } from '@store/shared';
import { Globe, Menu, Search, ShoppingBag, Smartphone, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { useCart } from '@/context/CartContext';
import { useLanguage } from '@/context/LanguageContext';
import { useStoreConfig } from '@/context/StoreConfigContext';
import { apiClient, resolveImageUrl } from '@/lib/api';

export function Header() {
  const { locale, toggleLocale, t } = useLanguage();
  const { totalQuantity } = useCart();
  const storeConfig = useStoreConfig();
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ProductDTO[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const storeName = pickLocalized(storeConfig.storeNameFr, storeConfig.storeNameAr, locale);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      apiClient
        .getProducts({ q: trimmed, limit: 5 })
        .then((res) => {
          setResults(res.items);
          setShowDropdown(true);
        })
        .catch(() => setResults([]));
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowDropdown(false);
    setMobileMenuOpen(false);
    const trimmed = query.trim();
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
  };

  const navLinks = [
    { href: '/shop', label: t.nav.shop },
    { href: '/shop?category=smartphones', label: t.nav.smartphones },
    { href: '/shop?category=accessories', label: t.nav.accessories },
    { href: '/shop?onSale=true', label: t.nav.promotions },
    { href: '/contact', label: t.nav.contact },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E5E7] bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E5E7] text-[#1D1D1F] lg:hidden hover:bg-[#F5F5F7]"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1D1D1F] text-white transition-transform group-hover:scale-105">
              <Smartphone className="h-4 w-4" />
            </span>
            <span className="text-sm sm:text-base font-semibold tracking-tight text-[#1D1D1F]">
              {storeName}
            </span>
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#6E6E73]">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-[#1D1D1F] whitespace-nowrap"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 flex-1 justify-end max-w-md">
          <div ref={searchBoxRef} className="relative hidden sm:block flex-1 max-w-xs">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E73]" />
              <input
                type="search"
                value={query}
                onFocus={() => results.length > 0 && setShowDropdown(true)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="h-9 w-full rounded-full border border-[#E5E5E7] bg-[#F5F5F7] ps-9 pe-3 text-xs sm:text-sm text-[#1D1D1F] placeholder:text-[#6E6E73] focus:border-[#0071E3] focus:bg-white focus:outline-none transition-colors"
              />
            </form>

            {showDropdown && results.length > 0 && (
              <div className="absolute inset-x-0 top-11 z-50 overflow-hidden rounded-2xl border border-[#E5E5E7] bg-white shadow-xl">
                {results.map((item) => (
                  <Link
                    key={item.id}
                    href={`/product/${item.slug}`}
                    onClick={() => setShowDropdown(false)}
                    className="flex items-center gap-3 px-3.5 py-2.5 hover:bg-[#F5F5F7] transition-colors border-b border-[#E5E5E7]/60 last:border-b-0"
                  >
                    <img
                      src={resolveImageUrl(item.images[0])}
                      alt={pickLocalized(item.nameFr, item.nameAr, locale)}
                      className="h-10 w-10 rounded-lg bg-[#F5F5F7] object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-[#1D1D1F]">
                        {pickLocalized(item.nameFr, item.nameAr, locale)}
                      </p>
                      <p className="text-xs text-[#6E6E73]">
                        {formatDzd(item.priceDzd, locale)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleLocale}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E5E7] px-3 text-xs font-medium text-[#1D1D1F] hover:bg-[#F5F5F7] transition-colors shrink-0"
            title="FR / العربية"
          >
            <Globe className="h-3.5 w-3.5 text-[#6E6E73]" />
            <span>{locale === 'fr' ? 'العربية' : 'FR'}</span>
          </button>

          <Link
            href="/cart"
            className="relative inline-flex h-9 items-center gap-2 rounded-full bg-[#1D1D1F] px-3.5 text-xs sm:text-sm font-medium text-white hover:bg-black transition-colors shrink-0"
            aria-label={t.nav.cart}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden md:inline">{t.nav.cart}</span>
            {totalQuantity > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#0071E3] px-1.5 text-[11px] font-semibold text-white">
                {totalQuantity}
              </span>
            )}
          </Link>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-[#E5E5E7] bg-white px-4 py-4 lg:hidden space-y-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6E73]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              className="h-10 w-full rounded-full border border-[#E5E5E7] bg-[#F5F5F7] ps-9 pe-3 text-sm text-[#1D1D1F] focus:border-[#0071E3] focus:bg-white focus:outline-none"
            />
          </form>
          <div className="grid grid-cols-2 gap-2 text-sm font-medium">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl bg-[#F5F5F7] px-3 py-2.5 text-[#1D1D1F]"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
