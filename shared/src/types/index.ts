export type Locale = 'fr' | 'ar';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'cod' | 'satim';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type OrderSource = 'web' | 'mobile';

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductVariant {
  name: string;
  colorHex: string;
  sku: string;
  stock: number;
  image?: string;
}

export interface CategoryDTO {
  id: string;
  nameFr: string;
  nameAr: string;
  slug: string;
  descriptionFr?: string;
  descriptionAr?: string;
  image?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface BrandDTO {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  isActive: boolean;
}

export interface ProductDTO {
  id: string;
  nameFr: string;
  nameAr: string;
  slug: string;
  brand: BrandDTO | null;
  category: CategoryDTO | null;
  priceDzd: number;
  compareAtPriceDzd?: number | null;
  shortDescriptionFr: string;
  shortDescriptionAr: string;
  descriptionFr: string;
  descriptionAr: string;
  specsFr: ProductSpec[];
  specsAr: ProductSpec[];
  images: string[];
  variants: ProductVariant[];
  totalStock: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  warrantyFr: string;
  warrantyAr: string;
  deliveryNoteFr: string;
  deliveryNoteAr: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ProductListQuery {
  q?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  featured?: boolean;
  newArrival?: boolean;
  bestSeller?: boolean;
  onSale?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'bestseller';
  page?: number;
  limit?: number;
}

export interface CommuneData {
  nameFr: string;
  nameAr: string;
}

export interface WilayaData {
  code: string;
  nameFr: string;
  nameAr: string;
  communes: CommuneData[];
}

export interface DeliveryWilayaDTO {
  wilayaCode: string;
  wilayaNameFr: string;
  wilayaNameAr: string;
  feeDzd: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  isActive: boolean;
  communes: CommuneData[];
}

export interface CartItemInput {
  productId: string;
  variantName?: string;
  quantity: number;
}

export interface ValidatedCartItem {
  productId: string;
  slug: string;
  nameFr: string;
  nameAr: string;
  brandName: string;
  variantName?: string;
  colorHex?: string;
  unitPriceDzd: number;
  compareAtPriceDzd?: number | null;
  quantity: number;
  availableStock: number;
  lineTotalDzd: number;
  image: string;
  inStock: boolean;
  adjusted: boolean;
}

export interface CartValidationResult {
  valid: boolean;
  items: ValidatedCartItem[];
  subtotalDzd: number;
  issues: Array<{
    productId: string;
    variantName?: string;
    code: 'not_found' | 'out_of_stock' | 'insufficient_stock';
    availableStock: number;
  }>;
}

export interface CaptchaChallengeDTO {
  token: string;
  imageDataUri: string;
  expiresInSeconds: number;
}

export interface CreateOrderInput {
  customerName: string;
  phone: string;
  wilayaCode: string;
  commune: string;
  address: string;
  deliveryInstructions?: string;
  paymentMethod: PaymentMethod;
  locale?: Locale;
  source?: OrderSource;
  acceptedTerms?: boolean;
  captchaToken?: string;
  captchaAnswer?: string;
  items: CartItemInput[];
}

export interface OrderItemDTO {
  productId: string;
  productNameFr: string;
  productNameAr: string;
  productSlug: string;
  productImage: string;
  variantName?: string;
  colorHex?: string;
  unitPriceDzd: number;
  quantity: number;
  lineTotalDzd: number;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  note?: string;
  updatedAt: string;
}

export interface SatimReceiptDTO {
  orderId: string;
  errorCode?: string;
  orderStatus?: number;
  actionCode?: number;
  actionCodeDescription?: string;
  respCode?: string;
  respCodeDesc?: string;
  approvalCode?: string;
  pan?: string;
  depositAmountDzd?: number;
  verifiedAt?: string;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  wilayaCode: string;
  wilayaNameFr: string;
  wilayaNameAr: string;
  commune: string;
  address: string;
  deliveryInstructions?: string;
  items: OrderItemDTO[];
  subtotalDzd: number;
  deliveryFeeDzd: number;
  totalDzd: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  locale?: Locale;
  source?: OrderSource;
  statusHistory: OrderStatusHistoryEntry[];
  receiptToken?: string;
  satimOrderId?: string;
  satimReceipt?: SatimReceiptDTO;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderResponse {
  order: OrderDTO;
  redirectUrl: string | null;
  message: string;
}

export interface SatimConfirmResponse {
  verified: boolean;
  paid: boolean;
  order: OrderDTO;
  satimMessage: string;
}

export interface StoreSettingsDTO {
  storeNameFr: string;
  storeNameAr: string;
  taglineFr: string;
  taglineAr: string;
  phone: string;
  whatsapp: string;
  email: string;
  addressFr: string;
  addressAr: string;
  hoursFr: string;
  hoursAr: string;
  legalEntityPlaceholderFr: string;
  legalEntityPlaceholderAr: string;
  rcPlaceholder: string;
  nifPlaceholder: string;
  nisPlaceholder: string;
  artPlaceholder: string;
  paymentMethods: {
    cod: { enabled: boolean };
    satim: { enabled: boolean; statusNoteFr: string; statusNoteAr: string };
  };
}
