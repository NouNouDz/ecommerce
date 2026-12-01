import mongoose, { Schema, type Document } from 'mongoose';

export interface IDeliveryConfig extends Document {
  wilayaCode: string;
  wilayaNameFr: string;
  wilayaNameAr: string;
  feeDzd: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DeliveryConfigSchema = new Schema<IDeliveryConfig>(
  {
    wilayaCode: { type: String, required: true, unique: true, trim: true },
    wilayaNameFr: { type: String, required: true, trim: true },
    wilayaNameAr: { type: String, required: true, trim: true },
    feeDzd: { type: Number, required: true, min: 0 },
    estimatedDaysMin: { type: Number, required: true, min: 1, default: 1 },
    estimatedDaysMax: { type: Number, required: true, min: 1, default: 3 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const DeliveryConfig =
  (mongoose.models.DeliveryConfig as mongoose.Model<IDeliveryConfig>) ||
  mongoose.model<IDeliveryConfig>('DeliveryConfig', DeliveryConfigSchema);
