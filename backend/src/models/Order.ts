import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type { OrderSource, OrderStatus, PaymentMethod, PaymentStatus } from '@store/shared';

export interface IOrderItem {
  product: Types.ObjectId;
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

export interface IOrderStatusHistory {
  status: OrderStatus;
  note?: string;
  updatedAt: Date;
}

export interface ISatimReceipt {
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
  verifiedAt?: Date;
}

export interface IOrder extends Document {
  orderNumber: string;
  receiptToken: string;
  customer: Types.ObjectId;
  customerName: string;
  phone: string;
  wilayaCode: string;
  wilayaNameFr: string;
  wilayaNameAr: string;
  commune: string;
  address: string;
  deliveryInstructions?: string;
  items: IOrderItem[];
  subtotalDzd: number;
  deliveryFeeDzd: number;
  totalDzd: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  locale?: 'fr' | 'ar';
  source?: OrderSource;
  satimOrderId?: string;
  satimReceipt?: ISatimReceipt;
  statusHistory: IOrderStatusHistory[];
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productNameFr: { type: String, required: true },
    productNameAr: { type: String, required: true },
    productSlug: { type: String, required: true },
    productImage: { type: String, default: '' },
    variantName: { type: String },
    colorHex: { type: String },
    unitPriceDzd: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotalDzd: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const OrderStatusHistorySchema = new Schema<IOrderStatusHistory>(
  {
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'],
      required: true,
    },
    note: { type: String, trim: true },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const SatimReceiptSchema = new Schema<ISatimReceipt>(
  {
    orderId: { type: String, required: true },
    errorCode: { type: String },
    orderStatus: { type: Number },
    actionCode: { type: Number },
    actionCodeDescription: { type: String },
    respCode: { type: String },
    respCodeDesc: { type: String },
    approvalCode: { type: String },
    pan: { type: String },
    depositAmountDzd: { type: Number },
    verifiedAt: { type: Date },
  },
  { _id: false },
);

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    receiptToken: { type: String, required: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true, index: true },
    wilayaCode: { type: String, required: true, trim: true },
    wilayaNameFr: { type: String, required: true, trim: true },
    wilayaNameAr: { type: String, required: true, trim: true },
    commune: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    deliveryInstructions: { type: String, trim: true, default: '' },
    items: { type: [OrderItemSchema], required: true },
    subtotalDzd: { type: Number, required: true, min: 0 },
    deliveryFeeDzd: { type: Number, required: true, min: 0 },
    totalDzd: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ['cod', 'satim'], required: true, default: 'cod' },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      required: true,
      default: 'pending',
    },
    orderStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'],
      required: true,
      default: 'pending',
      index: true,
    },
    locale: { type: String, enum: ['fr', 'ar'], default: 'fr' },
    source: { type: String, enum: ['web', 'mobile'], default: 'web' },
    satimOrderId: { type: String, trim: true, index: true },
    satimReceipt: { type: SatimReceiptSchema },
    statusHistory: { type: [OrderStatusHistorySchema], default: [] },
  },
  { timestamps: true },
);

export const Order =
  (mongoose.models.Order as mongoose.Model<IOrder>) ||
  mongoose.model<IOrder>('Order', OrderSchema);
