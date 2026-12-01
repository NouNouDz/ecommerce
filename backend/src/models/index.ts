import type {
  BrandDTO,
  CategoryDTO,
  OrderDTO,
  ProductDTO,
} from '@store/shared';
import type { IBrand } from './Brand';
import type { ICategory } from './Category';
import type { IOrder } from './Order';
import type { IProduct } from './Product';

export { AdminUser, type IAdminUser } from './AdminUser';
export { Brand, type IBrand } from './Brand';
export { Category, type ICategory } from './Category';
export { Customer, type ICustomer } from './Customer';
export { DeliveryConfig, type IDeliveryConfig } from './DeliveryConfig';
export { Order, type IOrder, type IOrderItem } from './Order';
export { Product, type IProduct, type IProductSpec, type IProductVariant } from './Product';
export { StoreSettings, type IStoreSettings } from './StoreSettings';

export function toCategoryDTO(doc: ICategory | Record<string, any>): CategoryDTO {
  return {
    id: String(doc._id),
    nameFr: doc.nameFr,
    nameAr: doc.nameAr,
    slug: doc.slug,
    descriptionFr: doc.descriptionFr || '',
    descriptionAr: doc.descriptionAr || '',
    image: doc.image || '',
    sortOrder: doc.sortOrder ?? 0,
    isActive: Boolean(doc.isActive),
  };
}

export function toBrandDTO(doc: IBrand | Record<string, any>): BrandDTO {
  return {
    id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    logo: doc.logo || '',
    isActive: Boolean(doc.isActive),
  };
}

export function toProductDTO(doc: IProduct | Record<string, any>): ProductDTO {
  const brandDoc = doc.brand && typeof doc.brand === 'object' && 'name' in doc.brand
    ? toBrandDTO(doc.brand)
    : null;
  const categoryDoc = doc.category && typeof doc.category === 'object' && 'nameFr' in doc.category
    ? toCategoryDTO(doc.category)
    : null;

  return {
    id: String(doc._id),
    nameFr: doc.nameFr,
    nameAr: doc.nameAr,
    slug: doc.slug,
    brand: brandDoc,
    category: categoryDoc,
    priceDzd: doc.priceDzd,
    compareAtPriceDzd: doc.compareAtPriceDzd ?? null,
    shortDescriptionFr: doc.shortDescriptionFr,
    shortDescriptionAr: doc.shortDescriptionAr,
    descriptionFr: doc.descriptionFr,
    descriptionAr: doc.descriptionAr,
    specsFr: (doc.specsFr || []).map((s: any) => ({ label: s.label, value: s.value })),
    specsAr: (doc.specsAr || []).map((s: any) => ({ label: s.label, value: s.value })),
    images: doc.images || [],
    variants: (doc.variants || []).map((v: any) => ({
      name: v.name,
      colorHex: v.colorHex,
      sku: v.sku,
      stock: v.stock,
      image: v.image,
    })),
    totalStock: doc.totalStock ?? 0,
    isFeatured: Boolean(doc.isFeatured),
    isNewArrival: Boolean(doc.isNewArrival),
    isBestSeller: Boolean(doc.isBestSeller),
    warrantyFr: doc.warrantyFr || '',
    warrantyAr: doc.warrantyAr || '',
    deliveryNoteFr: doc.deliveryNoteFr || '',
    deliveryNoteAr: doc.deliveryNoteAr || '',
    isActive: Boolean(doc.isActive),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}

export function toOrderDTO(doc: IOrder | Record<string, any>, includeToken = false): OrderDTO {
  return {
    id: String(doc._id),
    orderNumber: doc.orderNumber,
    customerName: doc.customerName,
    phone: doc.phone,
    wilayaCode: doc.wilayaCode,
    wilayaNameFr: doc.wilayaNameFr,
    wilayaNameAr: doc.wilayaNameAr,
    commune: doc.commune,
    address: doc.address,
    deliveryInstructions: doc.deliveryInstructions || '',
    items: (doc.items || []).map((item: any) => ({
      productId: String(item.product),
      productNameFr: item.productNameFr,
      productNameAr: item.productNameAr,
      productSlug: item.productSlug,
      productImage: item.productImage || '',
      variantName: item.variantName,
      colorHex: item.colorHex,
      unitPriceDzd: item.unitPriceDzd,
      quantity: item.quantity,
      lineTotalDzd: item.lineTotalDzd,
    })),
    subtotalDzd: doc.subtotalDzd,
    deliveryFeeDzd: doc.deliveryFeeDzd,
    totalDzd: doc.totalDzd,
    paymentMethod: doc.paymentMethod,
    paymentStatus: doc.paymentStatus,
    orderStatus: doc.orderStatus,
    locale: doc.locale || 'fr',
    statusHistory: (doc.statusHistory || []).map((h: any) => ({
      status: h.status,
      note: h.note,
      updatedAt: new Date(h.updatedAt).toISOString(),
    })),
    ...(includeToken ? { receiptToken: doc.receiptToken } : {}),
    satimOrderId: doc.satimOrderId,
    satimReceipt: doc.satimReceipt
      ? {
          orderId: doc.satimReceipt.orderId,
          errorCode: doc.satimReceipt.errorCode,
          orderStatus: doc.satimReceipt.orderStatus,
          actionCode: doc.satimReceipt.actionCode,
          actionCodeDescription: doc.satimReceipt.actionCodeDescription,
          respCode: doc.satimReceipt.respCode,
          respCodeDesc: doc.satimReceipt.respCodeDesc,
          approvalCode: doc.satimReceipt.approvalCode,
          pan: doc.satimReceipt.pan,
          depositAmountDzd: doc.satimReceipt.depositAmountDzd,
          verifiedAt: doc.satimReceipt.verifiedAt
            ? new Date(doc.satimReceipt.verifiedAt).toISOString()
            : undefined,
        }
      : undefined,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}
