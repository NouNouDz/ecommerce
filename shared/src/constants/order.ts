import type { OrderStatus, PaymentMethod, PaymentStatus } from '../types';

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    labelFr: string;
    labelAr: string;
    tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger';
  }
> = {
  pending: {
    labelFr: 'En attente',
    labelAr: 'قيد الانتظار',
    tone: 'warning',
  },
  confirmed: {
    labelFr: 'Confirmée',
    labelAr: 'مؤكدة',
    tone: 'info',
  },
  preparing: {
    labelFr: 'En préparation',
    labelAr: 'قيد التحضير',
    tone: 'info',
  },
  shipped: {
    labelFr: 'Expédiée',
    labelAr: 'تم الشحن',
    tone: 'info',
  },
  delivered: {
    labelFr: 'Livrée',
    labelAr: 'تم التوصيل',
    tone: 'success',
  },
  cancelled: {
    labelFr: 'Annulée',
    labelAr: 'ملغاة',
    tone: 'danger',
  },
};

export const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  { labelFr: string; labelAr: string }
> = {
  cod: {
    labelFr: 'Paiement à la livraison',
    labelAr: 'الدفع عند الاستلام',
  },
  satim: {
    labelFr: 'Carte CIB / Edahabia (SATIM)',
    labelAr: 'بطاقة CIB / الذهبية (SATIM)',
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { labelFr: string; labelAr: string }
> = {
  pending: {
    labelFr: 'À payer à la livraison',
    labelAr: 'يُدفع عند الاستلام',
  },
  paid: {
    labelFr: 'Payé',
    labelAr: 'مدفوع',
  },
  failed: {
    labelFr: 'Échoué',
    labelAr: 'فشل الدفع',
  },
  refunded: {
    labelFr: 'Remboursé',
    labelAr: 'مسترجع',
  },
};
