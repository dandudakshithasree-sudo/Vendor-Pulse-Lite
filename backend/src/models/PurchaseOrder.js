import mongoose from 'mongoose';
import { diffDaysUtc, getTodayUtcDay, normalizeSupplierName, normalizeToUtcDay } from '../utils/dateUtils.js';

export const PO_STATUSES = ['Pending', 'Delivered', 'Delayed', 'Cancelled'];

const purchaseOrderSchema = new mongoose.Schema(
  {
    poNumber: {
      type: String,
      required: [true, 'PO Number is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [50, 'PO Number cannot exceed 50 characters'],
    },
    supplierName: {
      type: String,
      required: [true, 'Supplier name is required'],
      trim: true,
      set: normalizeSupplierName,
      maxlength: [120, 'Supplier name cannot exceed 120 characters'],
    },
    itemDescription: {
      type: String,
      required: [true, 'Item description is required'],
      trim: true,
      maxlength: [500, 'Item description cannot exceed 500 characters'],
    },
    orderValue: {
      type: Number,
      required: [true, 'Order value is required'],
      min: [0, 'Order value cannot be negative'],
    },
    orderDate: {
      type: Date,
      required: [true, 'Order date is required'],
    },
    promisedDeliveryDate: {
      type: Date,
      required: [true, 'Promised delivery date is required'],
    },
    actualDeliveryDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: PO_STATUSES,
        message: 'Status must be one of: Pending, Delivered, Delayed, Cancelled',
      },
      default: 'Pending',
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Explicit indexes for fast lookup and analytics aggregation (poNumber already has unique: true)
purchaseOrderSchema.index({ supplierName: 1 });
purchaseOrderSchema.index({ status: 1, promisedDeliveryDate: 1 });

// Normalize date fields to UTC midnight before validation
purchaseOrderSchema.pre('validate', function normalizeDates(next) {
  if (this.orderDate) {
    this.orderDate = normalizeToUtcDay(this.orderDate) ?? this.orderDate;
  }
  if (this.promisedDeliveryDate) {
    this.promisedDeliveryDate = normalizeToUtcDay(this.promisedDeliveryDate) ?? this.promisedDeliveryDate;
  }
  if (this.actualDeliveryDate) {
    this.actualDeliveryDate = normalizeToUtcDay(this.actualDeliveryDate) ?? this.actualDeliveryDate;
  }

  if (this.orderDate && this.promisedDeliveryDate) {
    if (diffDaysUtc(this.promisedDeliveryDate, this.orderDate) < 0) {
      this.invalidate('promisedDeliveryDate', 'Promised delivery date cannot be before order date');
    }
  }

  if (this.status === 'Delivered' && !this.actualDeliveryDate) {
    this.invalidate('actualDeliveryDate', 'Actual delivery date is required when status is Delivered');
  }

  if (this.actualDeliveryDate && this.orderDate) {
    if (diffDaysUtc(this.actualDeliveryDate, this.orderDate) < 0) {
      this.invalidate('actualDeliveryDate', 'Actual delivery date cannot be before order date');
    }
  }

  next();
});

/**
 * Compute delivery performance metrics for this PO relative to referenceDate (defaults to today UTC).
 */
purchaseOrderSchema.methods.computeDeliveryMetrics = function computeDeliveryMetrics(referenceDate = getTodayUtcDay()) {
  if (this.status === 'Cancelled') {
    return {
      isCompleted: false,
      isOnTime: null,
      isDelayed: false,
      isOverdue: false,
      delayDays: 0,
    };
  }

  if (this.actualDeliveryDate) {
    const diff = diffDaysUtc(this.actualDeliveryDate, this.promisedDeliveryDate);
    return {
      isCompleted: true,
      isOnTime: diff <= 0,
      isDelayed: diff > 0,
      isOverdue: false,
      delayDays: Math.max(0, diff),
    };
  }

  const overdueDiff = diffDaysUtc(referenceDate, this.promisedDeliveryDate);
  const isOverdue = overdueDiff > 0;

  return {
    isCompleted: false,
    isOnTime: isOverdue ? false : null,
    isDelayed: this.status === 'Delayed' || isOverdue,
    isOverdue,
    delayDays: Math.max(0, overdueDiff),
  };
};

purchaseOrderSchema.virtual('delayDays').get(function getDelayDays() {
  return this.computeDeliveryMetrics().delayDays;
});

purchaseOrderSchema.virtual('isOnTime').get(function getIsOnTime() {
  return this.computeDeliveryMetrics().isOnTime;
});

purchaseOrderSchema.virtual('isDelayed').get(function getIsDelayed() {
  return this.computeDeliveryMetrics().isDelayed;
});

purchaseOrderSchema.virtual('isOverdue').get(function getIsOverdue() {
  return this.computeDeliveryMetrics().isOverdue;
});

purchaseOrderSchema.virtual('isCompleted').get(function getIsCompleted() {
  return this.computeDeliveryMetrics().isCompleted;
});

const PurchaseOrder = mongoose.model('PurchaseOrder', purchaseOrderSchema);

export default PurchaseOrder;
