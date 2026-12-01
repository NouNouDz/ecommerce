import mongoose, { Schema, type Document } from 'mongoose';

export interface IStoreSettings extends Document {
  singletonKey: string;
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
  createdAt: Date;
  updatedAt: Date;
}

const StoreSettingsSchema = new Schema<IStoreSettings>(
  {
    singletonKey: { type: String, required: true, unique: true, default: 'default' },
    storeNameFr: { type: String, required: true, trim: true },
    storeNameAr: { type: String, required: true, trim: true },
    taglineFr: { type: String, required: true, trim: true },
    taglineAr: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    whatsapp: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    addressFr: { type: String, required: true, trim: true },
    addressAr: { type: String, required: true, trim: true },
    hoursFr: { type: String, required: true, trim: true },
    hoursAr: { type: String, required: true, trim: true },
    legalEntityPlaceholderFr: { type: String, required: false, default: '', trim: true },
    legalEntityPlaceholderAr: { type: String, required: false, default: '', trim: true },
    rcPlaceholder: { type: String, required: false, default: '', trim: true },
    nifPlaceholder: { type: String, required: false, default: '', trim: true },
    nisPlaceholder: { type: String, required: false, default: '', trim: true },
    artPlaceholder: { type: String, required: false, default: '', trim: true },
  },
  { timestamps: true },
);

export const StoreSettings =
  (mongoose.models.StoreSettings as mongoose.Model<IStoreSettings>) ||
  mongoose.model<IStoreSettings>('StoreSettings', StoreSettingsSchema);
