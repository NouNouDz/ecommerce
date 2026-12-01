import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IProductSpec {
  label: string;
  value: string;
}

export interface IProductVariant {
  name: string;
  colorHex: string;
  sku: string;
  stock: number;
  image?: string;
}

export interface IProduct extends Document {
  nameFr: string;
  nameAr: string;
  slug: string;
  brand: Types.ObjectId;
  category: Types.ObjectId;
  priceDzd: number;
  compareAtPriceDzd?: number | null;
  shortDescriptionFr: string;
  shortDescriptionAr: string;
  descriptionFr: string;
  descriptionAr: string;
  specsFr: IProductSpec[];
  specsAr: IProductSpec[];
  images: string[];
  variants: IProductVariant[];
  totalStock: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  warrantyFr: string;
  warrantyAr: string;
  deliveryNoteFr: string;
  deliveryNoteAr: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSpecSchema = new Schema<IProductSpec>(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const ProductVariantSchema = new Schema<IProductVariant>(
  {
    name: { type: String, required: true, trim: true },
    colorHex: { type: String, required: true, trim: true, default: '#1D1D1F' },
    sku: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    image: { type: String, trim: true },
  },
  { _id: false },
);

const ProductSchema = new Schema<IProduct>(
  {
    nameFr: { type: String, required: true, trim: true },
    nameAr: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    brand: { type: Schema.Types.ObjectId, ref: 'Brand', required: true, index: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    priceDzd: { type: Number, required: true, min: 1 },
    compareAtPriceDzd: { type: Number, min: 1, default: null },
    shortDescriptionFr: { type: String, required: true, trim: true },
    shortDescriptionAr: { type: String, required: true, trim: true },
    descriptionFr: { type: String, required: true, trim: true },
    descriptionAr: { type: String, required: true, trim: true },
    specsFr: { type: [ProductSpecSchema], default: [] },
    specsAr: { type: [ProductSpecSchema], default: [] },
    images: { type: [String], default: [] },
    variants: { type: [ProductVariantSchema], default: [] },
    totalStock: { type: Number, required: true, min: 0, default: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
    isNewArrival: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    warrantyFr: { type: String, trim: true, default: '' },
    warrantyAr: { type: String, trim: true, default: '' },
    deliveryNoteFr: { type: String, trim: true, default: '' },
    deliveryNoteAr: { type: String, trim: true, default: '' },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

ProductSchema.index({ nameFr: 'text', nameAr: 'text', shortDescriptionFr: 'text', shortDescriptionAr: 'text' });

ProductSchema.pre('save', function syncTotalStock(next) {
  if (this.variants && this.variants.length > 0) {
    this.totalStock = this.variants.reduce((sum, v) => sum + Math.max(0, v.stock), 0);
  }
  next();
});

export const Product =
  (mongoose.models.Product as mongoose.Model<IProduct>) ||
  mongoose.model<IProduct>('Product', ProductSchema);
