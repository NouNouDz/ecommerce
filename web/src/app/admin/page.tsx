'use client';

import {
  formatDzd,
  ORDER_STATUS_META,
  pickLocalized,
  type BrandDTO,
  type CategoryDTO,
  type OrderDTO,
  type OrderStatus,
  type ProductDTO,
  type ProductVariant,
} from '@store/shared';
import {
  Edit3,
  LogOut,
  Package,
  Plus,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { API_BASE_URL, apiClient, resolveImageUrl } from '@/lib/api';

const TOKEN_STORAGE_KEY = 'dz_store_admin_token';

interface ProductFormState {
  id?: string;
  nameFr: string;
  nameAr: string;
  brandId: string;
  categoryId: string;
  priceDzd: string;
  compareAtPriceDzd: string;
  shortDescriptionFr: string;
  shortDescriptionAr: string;
  descriptionFr: string;
  descriptionAr: string;
  totalStock: string;
  images: string[];
  variants: ProductVariant[];
  specsTextFr: string;
  specsTextAr: string;
  warrantyFr: string;
  warrantyAr: string;
  deliveryNoteFr: string;
  deliveryNoteAr: string;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isActive: boolean;
}

const EMPTY_FORM: ProductFormState = {
  nameFr: '',
  nameAr: '',
  brandId: '',
  categoryId: '',
  priceDzd: '',
  compareAtPriceDzd: '',
  shortDescriptionFr: '',
  shortDescriptionAr: '',
  descriptionFr: '',
  descriptionAr: '',
  totalStock: '10',
  images: [],
  variants: [],
  specsTextFr: '',
  specsTextAr: '',
  warrantyFr: '',
  warrantyAr: '',
  deliveryNoteFr: '',
  deliveryNoteAr: '',
  isFeatured: false,
  isNewArrival: true,
  isBestSeller: false,
  isActive: true,
};

function parseSpecsLines(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.indexOf(':');
      if (idx === -1) return { label: line, value: '-' };
      return {
        label: line.slice(0, idx).trim(),
        value: line.slice(idx + 1).trim() || '-',
      };
    });
}

function formatSpecsLines(specs: Array<{ label: string; value: string }>) {
  return specs.map((s) => `${s.label}: ${s.value}`).join('\n');
}

export default function AdminPage() {
  const { locale } = useLanguage();

  const [token, setToken] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [email, setEmail] = useState('admin@store.dz');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [tab, setTab] = useState<'products' | 'orders'>('products');
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [brands, setBrands] = useState<BrandDTO[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  const authedFetch = async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401) {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
      }
      throw new Error(data.message || `Error (${res.status})`);
    }
    return data as T;
  };

  useEffect(() => {
    const saved = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!saved) {
      setAuthChecked(true);
      return;
    }
    fetch(`${API_BASE_URL}/api/admin/me`, {
      headers: { Authorization: `Bearer ${saved}` },
    })
      .then((res) => {
        if (res.ok) setToken(saved);
        else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      })
      .catch(() => {})
      .finally(() => setAuthChecked(true));
  }, []);

  const loadMetaAndData = async () => {
    if (!token) return;
    try {
      const [cats, brs, prodRes, ordRes] = await Promise.all([
        apiClient.getCategories(),
        apiClient.getBrands(),
        authedFetch<{ items: ProductDTO[] }>(
          `/api/admin/products${searchQuery ? `?q=${encodeURIComponent(searchQuery)}` : ''}`,
        ),
        authedFetch<{ items: OrderDTO[] }>(
          `/api/admin/orders?status=${encodeURIComponent(orderStatusFilter)}`,
        ),
      ]);
      setCategories(cats);
      setBrands(brs);
      setProducts(prodRes.items);
      setOrders(ordRes.items);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load data');
    }
  };

  useEffect(() => {
    if (token) {
      loadMetaAndData();
    }
  }, [token, orderStatusFilter]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.message || 'Identifiants invalides');
        return;
      }
      window.localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
      setToken(data.token);
      setPassword('');
    } catch {
      setLoginError('Serveur inaccessible');
    }
  };

  const handleLogout = () => {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
  };

  const openNewProduct = () => {
    setForm({
      ...EMPTY_FORM,
      brandId: brands[0]?.id || '',
      categoryId: categories[0]?.id || '',
    });
    setModalOpen(true);
  };

  const openEditProduct = (p: ProductDTO) => {
    setForm({
      id: p.id,
      nameFr: p.nameFr,
      nameAr: p.nameAr,
      brandId: p.brand?.id || brands[0]?.id || '',
      categoryId: p.category?.id || categories[0]?.id || '',
      priceDzd: String(p.priceDzd),
      compareAtPriceDzd: p.compareAtPriceDzd ? String(p.compareAtPriceDzd) : '',
      shortDescriptionFr: p.shortDescriptionFr,
      shortDescriptionAr: p.shortDescriptionAr,
      descriptionFr: p.descriptionFr,
      descriptionAr: p.descriptionAr,
      totalStock: String(p.totalStock),
      images: [...p.images],
      variants: p.variants.map((v) => ({ ...v })),
      specsTextFr: formatSpecsLines(p.specsFr),
      specsTextAr: formatSpecsLines(p.specsAr),
      warrantyFr: p.warrantyFr,
      warrantyAr: p.warrantyAr,
      deliveryNoteFr: p.deliveryNoteFr,
      deliveryNoteAr: p.deliveryNoteAr,
      isFeatured: p.isFeatured,
      isNewArrival: p.isNewArrival,
      isBestSeller: p.isBestSeller,
      isActive: p.isActive,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingImages(true);
    setErrorMessage('');
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('images', f));
      const res = await authedFetch<{ urls: string[] }>('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      setForm((prev) => ({ ...prev, images: [...prev.images, ...res.urls] }));
    } catch (err: any) {
      setErrorMessage(err.message || 'Upload failed');
    } finally {
      setUploadingImages(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    setErrorMessage('');
    try {
      const payload = {
        nameFr: form.nameFr.trim(),
        nameAr: form.nameAr.trim(),
        brandId: form.brandId,
        categoryId: form.categoryId,
        priceDzd: Number(form.priceDzd),
        compareAtPriceDzd: form.compareAtPriceDzd ? Number(form.compareAtPriceDzd) : null,
        shortDescriptionFr: form.shortDescriptionFr.trim(),
        shortDescriptionAr: form.shortDescriptionAr.trim(),
        descriptionFr: form.descriptionFr.trim(),
        descriptionAr: form.descriptionAr.trim(),
        specsFr: parseSpecsLines(form.specsTextFr),
        specsAr: parseSpecsLines(form.specsTextAr),
        images: form.images,
        variants: form.variants.map((v) => ({
          ...v,
          stock: Math.max(0, Number(v.stock) || 0),
        })),
        totalStock: Math.max(0, Number(form.totalStock) || 0),
        warrantyFr: form.warrantyFr.trim(),
        warrantyAr: form.warrantyAr.trim(),
        deliveryNoteFr: form.deliveryNoteFr.trim(),
        deliveryNoteAr: form.deliveryNoteAr.trim(),
        isFeatured: form.isFeatured,
        isNewArrival: form.isNewArrival,
        isBestSeller: form.isBestSeller,
        isActive: form.isActive,
      };

      if (form.id) {
        await authedFetch(`/api/admin/products/${form.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setStatusMessage('Produit mis à jour.');
      } else {
        await authedFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setStatusMessage('Produit ajouté.');
      }

      setModalOpen(false);
      await loadMetaAndData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Erreur lors de l’enregistrement');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (product: ProductDTO) => {
    if (!window.confirm(`Supprimer "${product.nameFr}" ?`)) return;
    try {
      await authedFetch(`/api/admin/products/${product.id}`, { method: 'DELETE' });
      setStatusMessage('Produit supprimé.');
      await loadMetaAndData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Suppression impossible');
    }
  };

  const handleQuickStockOrPrice = async (
    product: ProductDTO,
    patch: { priceDzd?: number; totalStock?: number },
  ) => {
    try {
      await authedFetch(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setStatusMessage('Mis à jour.');
      await loadMetaAndData();
    } catch (err: any) {
      setErrorMessage(err.message);
    }
  };

  const handleOrderStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await authedFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ orderStatus: nextStatus }),
      });
      setStatusMessage('Statut de commande mis à jour.');
      await loadMetaAndData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Mise à jour impossible');
    }
  };

  if (!authChecked) {
    return <div className="mx-auto max-w-md p-16 text-center text-sm text-[#6E6E73]">...</div>;
  }

  if (!token) {
    return (
      <div className="mx-auto max-w-md px-4 py-20">
        <div className="rounded-3xl border border-[#E5E5E7] bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold text-[#1D1D1F]">Administration</h1>
          <p className="mt-1 text-sm text-[#6E6E73]">
            Gestion simple des produits et des commandes.
          </p>

          {loginError && (
            <div className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">E-mail</label>
              <input
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E5E5E7] px-3.5 text-sm focus:border-[#0071E3] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Mot de passe</label>
              <input
                type="password"
                dir="ltr"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E5E5E7] px-3.5 text-sm focus:border-[#0071E3] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-11 w-full rounded-full bg-[#1D1D1F] text-sm font-semibold text-white hover:bg-black"
            >
              Se connecter
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Minimal Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E7] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-[#1D1D1F]">Gestion Boutique</h1>
          <p className="text-xs text-[#6E6E73]">Produits, prix, stocks et commandes</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${
              tab === 'products'
                ? 'bg-[#1D1D1F] text-white'
                : 'border border-[#E5E5E7] text-[#1D1D1F]'
            }`}
          >
            <Package className="h-4 w-4" />
            <span>Produits ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${
              tab === 'orders'
                ? 'bg-[#1D1D1F] text-white'
                : 'border border-[#E5E5E7] text-[#1D1D1F]'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Commandes ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E7] px-3.5 py-2 text-xs font-medium text-[#6E6E73] hover:text-red-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <span>{statusMessage}</span>
          <button type="button" onClick={() => setStatusMessage('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {errorMessage && (
        <div className="flex items-center justify-between rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {tab === 'products' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadMetaAndData();
              }}
              className="flex gap-2"
            >
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un produit..."
                className="h-10 w-64 rounded-full border border-[#E5E5E7] px-4 text-sm focus:border-[#0071E3] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-full border border-[#E5E5E7] px-4 text-xs font-semibold"
              >
                OK
              </button>
            </form>

            <button
              type="button"
              onClick={openNewProduct}
              className="inline-flex items-center gap-2 rounded-full bg-[#0071E3] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0077ED]"
            >
              <Plus className="h-4 w-4" />
              <span>Ajouter un produit</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#E5E5E7] bg-white">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-[#E5E5E7] bg-[#FAFAFA] text-xs uppercase text-[#6E6E73]">
                <tr>
                  <th className="px-4 py-3 text-start">Produit</th>
                  <th className="px-4 py-3 text-start">Catégorie</th>
                  <th className="px-4 py-3 text-start">Prix (DZD)</th>
                  <th className="px-4 py-3 text-start">Stock</th>
                  <th className="px-4 py-3 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E7]">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveImageUrl(p.images[0])}
                          alt={p.nameFr}
                          className="h-11 w-11 rounded-lg bg-[#F5F5F7] object-contain p-1"
                        />
                        <div>
                          <p className="font-semibold text-[#1D1D1F]">{p.nameFr}</p>
                          <p className="text-xs text-[#6E6E73]">
                            {p.brand?.name} · {p.isActive ? 'Actif' : 'Masqué'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#6E6E73]">
                      {p.category ? pickLocalized(p.category.nameFr, p.category.nameAr, locale) : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        defaultValue={p.priceDzd}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (val > 0 && val !== p.priceDzd) {
                            handleQuickStockOrPrice(p, { priceDzd: val });
                          }
                        }}
                        className="h-8 w-28 rounded-lg border border-[#E5E5E7] px-2 text-xs font-semibold"
                      />
                    </td>
                    <td className="px-4 py-3">
                      {p.variants.length > 0 ? (
                        <span className="font-medium text-xs text-[#1D1D1F]">
                          {p.totalStock} ({p.variants.length} var.)
                        </span>
                      ) : (
                        <input
                          type="number"
                          min="0"
                          defaultValue={p.totalStock}
                          onBlur={(e) => {
                            const val = Number(e.target.value);
                            if (val >= 0 && val !== p.totalStock) {
                              handleQuickStockOrPrice(p, { totalStock: val });
                            }
                          }}
                          className="h-8 w-20 rounded-lg border border-[#E5E5E7] px-2 text-xs font-semibold"
                        />
                      )}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          className="rounded-lg border border-[#E5E5E7] p-1.5 text-[#1D1D1F] hover:bg-[#F5F5F7]"
                          title="Modifier"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          className="rounded-lg border border-[#E5E5E7] p-1.5 text-red-600 hover:bg-red-50"
                          title="Supprimer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['all', 'pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderStatusFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                    orderStatusFilter === st
                      ? 'bg-[#1D1D1F] text-white'
                      : 'border border-[#E5E5E7] bg-white text-[#6E6E73]'
                  }`}
                >
                  {st === 'all' ? 'Toutes' : ORDER_STATUS_META[st].labelFr}
                </button>
              ),
            )}
          </div>

          <div className="space-y-3">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-[#E5E5E7] bg-white p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E7] pb-3">
                  <div>
                    <span className="font-mono text-sm font-bold text-[#1D1D1F]">
                      {order.orderNumber}
                    </span>
                    <span className="ms-3 text-xs text-[#6E6E73]">
                      {new Date(order.createdAt).toLocaleString('fr-DZ')}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-[#1D1D1F]">
                      {formatDzd(order.totalDzd, 'fr')}
                    </span>
                    <select
                      value={order.orderStatus}
                      onChange={(e) =>
                        handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                      }
                      className="h-9 rounded-full border border-[#E5E5E7] bg-[#F5F5F7] px-3 text-xs font-semibold text-[#1D1D1F]"
                    >
                      {(['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map(
                        (s) => (
                          <option key={s} value={s}>
                            {ORDER_STATUS_META[s].labelFr}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 text-xs sm:grid-cols-2">
                  <div className="space-y-1">
                    <p className="font-semibold text-[#1D1D1F]">
                      {order.customerName} · <span dir="ltr">{order.phone}</span>
                    </p>
                    <p className="text-[#6E6E73]">
                      {order.wilayaCode} - {order.wilayaNameFr}, {order.commune} — {order.address}
                    </p>
                  </div>
                  <div className="space-y-1">
                    {order.items.map((item, idx) => (
                      <p key={idx} className="text-[#1D1D1F]">
                        {item.quantity} × {item.productNameFr}
                        {item.variantName ? ` (${item.variantName})` : ''} —{' '}
                        {formatDzd(item.lineTotalDzd, 'fr')}
                      </p>
                    ))}
                    <p className="text-[#6E6E73]">
                      Livraison : {formatDzd(order.deliveryFeeDzd, 'fr')} · Paiement :{' '}
                      {order.paymentMethod.toUpperCase()} ({order.paymentStatus})
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between border-b border-[#E5E5E7] pb-3">
              <h2 className="text-lg font-bold">
                {form.id ? 'Modifier le produit' : 'Nouveau produit'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full p-1 hover:bg-[#F5F5F7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-sm">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Nom (FR) *</label>
                  <input
                    required
                    value={form.nameFr}
                    onChange={(e) => setForm({ ...form, nameFr: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E5E5E7] px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Nom (AR) *</label>
                  <input
                    required
                    dir="rtl"
                    value={form.nameAr}
                    onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E5E5E7] px-3"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Catégorie *</label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E5E5E7] bg-white px-2.5"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.nameFr}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Marque *</label>
                  <select
                    required
                    value={form.brandId}
                    onChange={(e) => setForm({ ...form, brandId: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E5E5E7] bg-white px-2.5"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Prix (DZD) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.priceDzd}
                    onChange={(e) => setForm({ ...form, priceDzd: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E5E5E7] px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Ancien prix (DZD)</label>
                  <input
                    type="number"
                    min="1"
                    value={form.compareAtPriceDzd}
                    onChange={(e) => setForm({ ...form, compareAtPriceDzd: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E5E5E7] px-3"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Résumé (FR) *</label>
                  <input
                    required
                    value={form.shortDescriptionFr}
                    onChange={(e) => setForm({ ...form, shortDescriptionFr: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E5E5E7] px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Résumé (AR) *</label>
                  <input
                    required
                    dir="rtl"
                    value={form.shortDescriptionAr}
                    onChange={(e) => setForm({ ...form, shortDescriptionAr: e.target.value })}
                    className="h-10 w-full rounded-xl border border-[#E5E5E7] px-3"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Description (FR) *</label>
                  <textarea
                    rows={3}
                    required
                    value={form.descriptionFr}
                    onChange={(e) => setForm({ ...form, descriptionFr: e.target.value })}
                    className="w-full rounded-xl border border-[#E5E5E7] p-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Description (AR) *</label>
                  <textarea
                    rows={3}
                    dir="rtl"
                    required
                    value={form.descriptionAr}
                    onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })}
                    className="w-full rounded-xl border border-[#E5E5E7] p-3"
                  />
                </div>
              </div>

              {/* Images */}
              <div className="space-y-2 rounded-2xl border border-[#E5E5E7] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Images du produit *</span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#F5F5F7] px-3.5 py-1.5 text-xs font-semibold hover:bg-[#E5E5E7]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingImages ? 'Envoi...' : 'Importer des images'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files)}
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.images.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative h-16 w-16 rounded-xl border bg-[#F5F5F7] p-1">
                      <img src={resolveImageUrl(url)} alt="" className="h-full w-full object-contain" />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute -end-1.5 -top-1.5 rounded-full bg-red-600 p-0.5 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stock & Variants */}
              <div className="space-y-3 rounded-2xl border border-[#E5E5E7] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Stock & Variantes de couleur</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        variants: [
                          ...prev.variants,
                          {
                            name: 'Noir',
                            colorHex: '#1D1D1F',
                            sku: `SKU-${Date.now().toString(36).toUpperCase()}`,
                            stock: 5,
                          },
                        ],
                      }))
                    }
                    className="rounded-full border border-[#E5E5E7] px-3 py-1 text-xs font-medium"
                  >
                    + Ajouter couleur
                  </button>
                </div>

                {form.variants.length === 0 ? (
                  <div className="w-40">
                    <label className="mb-1 block text-xs text-[#6E6E73]">Stock total</label>
                    <input
                      type="number"
                      min="0"
                      value={form.totalStock}
                      onChange={(e) => setForm({ ...form, totalStock: e.target.value })}
                      className="h-9 w-full rounded-xl border border-[#E5E5E7] px-3"
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {form.variants.map((v, idx) => (
                      <div key={idx} className="grid grid-cols-12 items-center gap-2">
                        <input
                          placeholder="Couleur"
                          value={v.name}
                          onChange={(e) => {
                            const next = [...form.variants];
                            next[idx] = { ...v, name: e.target.value };
                            setForm({ ...form, variants: next });
                          }}
                          className="col-span-4 h-9 rounded-lg border border-[#E5E5E7] px-2.5 text-xs"
                        />
                        <input
                          type="color"
                          value={v.colorHex}
                          onChange={(e) => {
                            const next = [...form.variants];
                            next[idx] = { ...v, colorHex: e.target.value };
                            setForm({ ...form, variants: next });
                          }}
                          className="col-span-2 h-9 w-full rounded-lg border border-[#E5E5E7] p-1"
                        />
                        <input
                          placeholder="SKU"
                          value={v.sku}
                          onChange={(e) => {
                            const next = [...form.variants];
                            next[idx] = { ...v, sku: e.target.value };
                            setForm({ ...form, variants: next });
                          }}
                          className="col-span-3 h-9 rounded-lg border border-[#E5E5E7] px-2.5 text-xs"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder="Stock"
                          value={v.stock}
                          onChange={(e) => {
                            const next = [...form.variants];
                            next[idx] = { ...v, stock: Number(e.target.value) };
                            setForm({ ...form, variants: next });
                          }}
                          className="col-span-2 h-9 rounded-lg border border-[#E5E5E7] px-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.filter((_, i) => i !== idx),
                            }))
                          }
                          className="col-span-1 flex justify-center text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Spécifications FR (Clé: Valeur par ligne)
                  </label>
                  <textarea
                    rows={3}
                    value={form.specsTextFr}
                    onChange={(e) => setForm({ ...form, specsTextFr: e.target.value })}
                    placeholder="Écran: 6.3 OLED&#10;Stockage: 256 Go"
                    className="w-full rounded-xl border border-[#E5E5E7] p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Spécifications AR (Clé: Valeur par ligne)
                  </label>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={form.specsTextAr}
                    onChange={(e) => setForm({ ...form, specsTextAr: e.target.value })}
                    className="w-full rounded-xl border border-[#E5E5E7] p-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  En vedette
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={form.isNewArrival}
                    onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })}
                  />
                  Nouveauté
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={form.isBestSeller}
                    onChange={(e) => setForm({ ...form, isBestSeller: e.target.checked })}
                  />
                  Meilleure vente
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Visible en boutique
                </label>
              </div>

              <div className="flex justify-end gap-3 border-t border-[#E5E5E7] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-[#E5E5E7] px-5 py-2 text-xs font-semibold"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingProduct || form.images.length === 0}
                  className="rounded-full bg-[#1D1D1F] px-6 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {savingProduct ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
