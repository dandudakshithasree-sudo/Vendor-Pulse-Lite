import { z } from 'zod';
import { diffDaysUtc, normalizeSupplierName, normalizeToUtcDay } from '../utils/dateUtils.js';

const PO_STATUSES = ['Pending', 'Delivered', 'Delayed', 'Cancelled'];

const parseRequiredDate = (fieldName) =>
  z.preprocess(
    (val) => (val === '' || val === null || val === undefined ? undefined : val),
    z
      .union([z.string(), z.date()], {
        required_error: `${fieldName} is required`,
        invalid_type_error: `${fieldName} must be a valid date`,
      })
      .transform((val, ctx) => {
        const parsed = normalizeToUtcDay(val);
        if (!parsed) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${fieldName} must be a valid date`,
          });
          return z.NEVER;
        }
        return parsed;
      })
  );

const parseOptionalDate = (fieldName) =>
  z.preprocess(
    (val) => (val === '' || val === undefined ? null : val),
    z
      .union([z.null(), z.string(), z.date()])
      .transform((val, ctx) => {
        if (val === null) return null;
        const parsed = normalizeToUtcDay(val);
        if (!parsed) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${fieldName} must be a valid date`,
          });
          return z.NEVER;
        }
        return parsed;
      })
  );

const basePOFields = {
  poNumber: z
    .string({ required_error: 'PO Number is required' })
    .trim()
    .min(2, 'PO Number must be at least 2 characters')
    .max(50, 'PO Number cannot exceed 50 characters')
    .transform((v) => v.toUpperCase()),
  supplierName: z
    .string({ required_error: 'Supplier name is required' })
    .transform(normalizeSupplierName)
    .pipe(
      z
        .string()
        .min(2, 'Supplier name must be at least 2 characters')
        .max(120, 'Supplier name cannot exceed 120 characters')
    ),
  itemDescription: z
    .string({ required_error: 'Item description is required' })
    .trim()
    .min(2, 'Item description must be at least 2 characters')
    .max(500, 'Item description cannot exceed 500 characters'),
  orderValue: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() !== '' ? Number(val) : val),
    z
      .number({
        required_error: 'Order value is required',
        invalid_type_error: 'Order value must be a valid number',
      })
      .finite('Order value must be a finite number')
      .nonnegative('Order value cannot be negative')
  ),
  orderDate: parseRequiredDate('Order date'),
  promisedDeliveryDate: parseRequiredDate('Promised delivery date'),
  actualDeliveryDate: parseOptionalDate('Actual delivery date').optional().default(null),
  status: z.enum(PO_STATUSES).optional().default('Pending'),
  notes: z
    .string()
    .trim()
    .max(1000, 'Notes cannot exceed 1000 characters')
    .optional()
    .default(''),
};

function applyCrossFieldRules(data, ctx) {
  if (data.orderDate && data.promisedDeliveryDate) {
    if (diffDaysUtc(data.promisedDeliveryDate, data.orderDate) < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['promisedDeliveryDate'],
        message: 'Promised delivery date cannot be before order date',
      });
    }
  }

  if (data.status === 'Delivered' && !data.actualDeliveryDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['actualDeliveryDate'],
      message: 'Actual delivery date is required when marking a PO as Delivered',
    });
  }

  if (data.actualDeliveryDate && data.orderDate) {
    if (diffDaysUtc(data.actualDeliveryDate, data.orderDate) < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['actualDeliveryDate'],
        message: 'Actual delivery date cannot be before order date',
      });
    }
  }
}

export const createPOSchema = z.object(basePOFields).superRefine(applyCrossFieldRules);

export const updatePOSchema = z
  .object({
    poNumber: basePOFields.poNumber.optional(),
    supplierName: basePOFields.supplierName.optional(),
    itemDescription: basePOFields.itemDescription.optional(),
    orderValue: basePOFields.orderValue.optional(),
    orderDate: basePOFields.orderDate.optional(),
    promisedDeliveryDate: basePOFields.promisedDeliveryDate.optional(),
    actualDeliveryDate: parseOptionalDate('Actual delivery date').optional(),
    status: z.enum(PO_STATUSES).optional(),
    notes: z.string().trim().max(1000, 'Notes cannot exceed 1000 characters').optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const mergedPOValidationSchema = z.object(basePOFields).superRefine(applyCrossFieldRules);
