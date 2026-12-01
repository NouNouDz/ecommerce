'use client';

import type { CartItemInput, ProductDTO } from '@store/shared';
import React, { createContext, useContext, useEffect, useState } from 'react';

export interface LocalCartItem {
  productId: string;
  slug: string;
  nameFr: string;
  nameAr: string;
  brandName: string;
  priceDzd: number;
  compareAtPriceDzd?: number | null;
  variantName?: string;
  colorHex?: string;
  image: string;
  quantity: number;
  maxStock: number;
}

interface CartContextValue {
  items: LocalCartItem[];
  totalQuantity: number;
  subtotalDzd: number;
  addItem: (product: ProductDTO, quantity?: number, variantName?: string) => void;
  updateQuantity: (productId: string, variantName: string | undefined, quantity: number) => void;
  removeItem: (productId: string, variantName: string | undefined) => void;
  clearCart: () => void;
  toCartInputs: () => CartItemInput[];
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const STORAGE_KEY = 'dz_store_cart_v1';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<LocalCartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const addItem = (product: ProductDTO, quantity = 1, variantName?: string) => {
    const matchedVariant =
      product.variants.length > 0
        ? product.variants.find((v) => v.name === variantName) || product.variants[0]
        : undefined;

    const maxStock = matchedVariant ? matchedVariant.stock : product.totalStock;
    if (maxStock <= 0) return;

    const chosenVariantName = matchedVariant?.name;
    const image = matchedVariant?.image || product.images[0] || '';

    setItems((prev) => {
      const index = prev.findIndex(
        (item) => item.productId === product.id && (item.variantName || '') === (chosenVariantName || ''),
      );
      if (index >= 0) {
        const next = [...prev];
        const existing = next[index];
        next[index] = {
          ...existing,
          priceDzd: product.priceDzd,
          compareAtPriceDzd: product.compareAtPriceDzd,
          maxStock,
          quantity: Math.min(maxStock, existing.quantity + quantity),
        };
        return next;
      }

      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          nameFr: product.nameFr,
          nameAr: product.nameAr,
          brandName: product.brand?.name || '',
          priceDzd: product.priceDzd,
          compareAtPriceDzd: product.compareAtPriceDzd,
          variantName: chosenVariantName,
          colorHex: matchedVariant?.colorHex,
          image,
          quantity: Math.min(maxStock, Math.max(1, quantity)),
          maxStock,
        },
      ];
    });
  };

  const updateQuantity = (productId: string, variantName: string | undefined, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter(
          (i) => !(i.productId === productId && (i.variantName || '') === (variantName || '')),
        );
      }
      return prev.map((item) => {
        if (item.productId === productId && (item.variantName || '') === (variantName || '')) {
          return { ...item, quantity: Math.min(Math.max(1, quantity), Math.max(1, item.maxStock)) };
        }
        return item;
      });
    });
  };

  const removeItem = (productId: string, variantName: string | undefined) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && (i.variantName || '') === (variantName || '')),
      ),
    );
  };

  const clearCart = () => setItems([]);

  const toCartInputs = (): CartItemInput[] =>
    items.map((i) => ({
      productId: i.productId,
      variantName: i.variantName,
      quantity: i.quantity,
    }));

  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotalDzd = items.reduce((sum, item) => sum + item.priceDzd * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        totalQuantity,
        subtotalDzd,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        toCartInputs,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
