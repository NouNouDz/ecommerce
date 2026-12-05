import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartItemInput, ProductDTO } from '@store/shared';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface MobileCartItem {
  productId: string;
  slug: string;
  nameFr: string;
  nameAr: string;
  brandName: string;
  priceDzd: number;
  variantName?: string;
  colorHex?: string;
  image: string;
  quantity: number;
  maxStock: number;
}

interface CartContextValue {
  items: MobileCartItem[];
  totalQuantity: number;
  subtotalDzd: number;
  addItem: (product: ProductDTO, quantity?: number, variantName?: string) => void;
  updateQuantity: (productId: string, variantName: string | undefined, quantity: number) => void;
  removeItem: (productId: string, variantName: string | undefined) => void;
  clearCart: () => void;
  toCartInputs: () => CartItemInput[];
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const STORAGE_KEY = 'atlas_mobile_cart_v1';

export function MobileCartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<MobileCartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setItems(parsed);
        }
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items)).catch(() => {});
  }, [items, hydrated]);

  const addItem = useCallback((product: ProductDTO, quantity = 1, variantName?: string) => {
    const matchedVariant =
      product.variants.length > 0
        ? product.variants.find((v) => v.name === variantName) || product.variants[0]
        : undefined;

    const maxStock = matchedVariant ? matchedVariant.stock : product.totalStock;
    if (maxStock <= 0) return;

    const chosenVariant = matchedVariant?.name;
    const image = matchedVariant?.image || product.images[0] || '';

    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === product.id && (i.variantName || '') === (chosenVariant || ''),
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          priceDzd: product.priceDzd,
          maxStock,
          quantity: Math.min(maxStock, next[idx].quantity + quantity),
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
          variantName: chosenVariant,
          colorHex: matchedVariant?.colorHex,
          image,
          quantity: Math.min(maxStock, Math.max(1, quantity)),
          maxStock,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback(
    (productId: string, variantName: string | undefined, quantity: number) => {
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
    },
    [],
  );

  const removeItem = useCallback((productId: string, variantName: string | undefined) => {
    setItems((prev) =>
      prev.filter(
        (i) => !(i.productId === productId && (i.variantName || '') === (variantName || '')),
      ),
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const toCartInputs = useCallback(
    (): CartItemInput[] =>
      items.map((i) => ({
        productId: i.productId,
        variantName: i.variantName,
        quantity: i.quantity,
      })),
    [items],
  );

  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalDzd = items.reduce((sum, i) => sum + i.priceDzd * i.quantity, 0);

  const value = useMemo(
    () => ({
      items,
      totalQuantity,
      subtotalDzd,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      toCartInputs,
    }),
    [items, totalQuantity, subtotalDzd, addItem, updateQuantity, removeItem, clearCart, toCartInputs],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useMobileCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useMobileCart must be used within MobileCartProvider');
  return ctx;
}
