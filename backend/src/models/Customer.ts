import mongoose, { Schema, type Document } from 'mongoose';

export interface ICustomer extends Document {
  fullName: string;
  phone: string;
  normalizedPhone: string;
  wilayaCode: string;
  commune: string;
  address: string;
  ordersCount: number;
  lastOrderAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    normalizedPhone: { type: String, required: true, unique: true, trim: true },
    wilayaCode: { type: String, required: true, trim: true },
    commune: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    ordersCount: { type: Number, default: 0, min: 0 },
    lastOrderAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const Customer =
  (mongoose.models.Customer as mongoose.Model<ICustomer>) ||
  mongoose.model<ICustomer>('Customer', CustomerSchema);
