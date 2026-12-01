import type {
  BrandDTO,
  CaptchaChallengeDTO,
  CartItemInput,
  CartValidationResult,
  CategoryDTO,
  CreateOrderInput,
  CreateOrderResponse,
  DeliveryWilayaDTO,
  Locale,
  OrderDTO,
  PaginatedResponse,
  ProductDTO,
  ProductListQuery,
  SatimConfirmResponse,
  StoreSettingsDTO,
} from '../types';

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  getToken?: () => string | null | undefined;
}

export class StoreApiClient {
  private readonly baseUrl: string;
  private readonly getToken?: () => string | null | undefined;

  constructor(options: ApiClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.getToken = options.getToken;
  }

  resolveAssetUrl(pathOrUrl?: string | null): string {
    if (!pathOrUrl) return '';
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
      return pathOrUrl;
    }
    const normalized = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
    return `${this.baseUrl}${normalized}`;
  }

  async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    const headers = new Headers(init.headers);

    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }
    if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const token = this.getToken?.();
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const response = await fetch(url, {
      ...init,
      headers,
    });

    const text = await response.text();
    let data: unknown = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { message: text };
      }
    }

    if (!response.ok) {
      const payload = (data ?? {}) as { message?: string; code?: string; details?: unknown };
      throw new ApiError(
        payload.message || `Request failed (${response.status})`,
        response.status,
        payload.code,
        payload.details,
      );
    }

    return data as T;
  }

  getStoreConfig(): Promise<StoreSettingsDTO> {
    return this.request<StoreSettingsDTO>('/api/store/config');
  }

  getCategories(): Promise<CategoryDTO[]> {
    return this.request<CategoryDTO[]>('/api/categories');
  }

  getBrands(): Promise<BrandDTO[]> {
    return this.request<BrandDTO[]>('/api/brands');
  }

  getProducts(query: ProductListQuery = {}): Promise<PaginatedResponse<ProductDTO>> {
    const params = new URLSearchParams();
    if (query.q) params.set('q', query.q);
    if (query.category) params.set('category', query.category);
    if (query.brand) params.set('brand', query.brand);
    if (query.minPrice !== undefined) params.set('minPrice', String(query.minPrice));
    if (query.maxPrice !== undefined) params.set('maxPrice', String(query.maxPrice));
    if (query.featured) params.set('featured', 'true');
    if (query.newArrival) params.set('newArrival', 'true');
    if (query.bestSeller) params.set('bestSeller', 'true');
    if (query.onSale) params.set('onSale', 'true');
    if (query.sort) params.set('sort', query.sort);
    if (query.page !== undefined) params.set('page', String(query.page));
    if (query.limit !== undefined) params.set('limit', String(query.limit));
    const qs = params.toString();
    return this.request<PaginatedResponse<ProductDTO>>(`/api/products${qs ? `?${qs}` : ''}`);
  }

  getProductBySlug(slug: string): Promise<{ product: ProductDTO; related: ProductDTO[] }> {
    return this.request<{ product: ProductDTO; related: ProductDTO[] }>(
      `/api/products/${encodeURIComponent(slug)}`,
    );
  }

  getDeliveryWilayas(): Promise<DeliveryWilayaDTO[]> {
    return this.request<DeliveryWilayaDTO[]>('/api/delivery/wilayas');
  }

  validateCart(items: CartItemInput[]): Promise<CartValidationResult> {
    return this.request<CartValidationResult>('/api/cart/validate', {
      method: 'POST',
      body: JSON.stringify({ items }),
    });
  }

  getCaptcha(): Promise<CaptchaChallengeDTO> {
    return this.request<CaptchaChallengeDTO>('/api/captcha');
  }

  createOrder(input: CreateOrderInput): Promise<CreateOrderResponse> {
    return this.request<CreateOrderResponse>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  confirmSatimOrder(orderId: string, locale?: Locale): Promise<SatimConfirmResponse> {
    return this.request<SatimConfirmResponse>('/api/orders/satim/confirm', {
      method: 'POST',
      body: JSON.stringify({ orderId, locale }),
    });
  }

  getSatimReceiptPdfUrl(orderId: string, locale: Locale = 'fr'): string {
    return `${this.baseUrl}/api/orders/satim/receipt/${encodeURIComponent(orderId)}/pdf?locale=${locale}`;
  }

  emailSatimReceipt(
    orderId: string,
    email: string,
    locale: Locale = 'fr',
  ): Promise<{ sent: boolean; message: string }> {
    return this.request<{ sent: boolean; message: string }>('/api/orders/satim/email-receipt', {
      method: 'POST',
      body: JSON.stringify({ orderId, email, locale }),
    });
  }

  getOrder(orderNumber: string, options?: { phone?: string; token?: string }): Promise<OrderDTO> {
    const params = new URLSearchParams();
    if (options?.phone) params.set('phone', options.phone);
    if (options?.token) params.set('token', options.token);
    const qs = params.toString();
    return this.request<OrderDTO>(`/api/orders/${encodeURIComponent(orderNumber)}${qs ? `?${qs}` : ''}`);
  }
}
