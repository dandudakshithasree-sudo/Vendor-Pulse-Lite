import PurchaseOrder from '../models/PurchaseOrder.js';
import { AppError } from '../middleware/errorHandler.js';
import { mergedPOValidationSchema } from '../validators/poValidator.js';
import { getTodayUtcDay } from '../utils/dateUtils.js';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function getAllPOs(req, res, next) {
  try {
    const { search, supplier, status, delayedOnly } = req.query;
    const conditions = [];

    if (search && String(search).trim() !== '') {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      conditions.push({
        $or: [{ poNumber: regex }, { supplierName: regex }, { itemDescription: regex }],
      });
    }

    if (supplier && String(supplier).trim() !== '' && supplier !== 'All') {
      conditions.push({
        supplierName: new RegExp(`^${escapeRegex(String(supplier).trim())}$`, 'i'),
      });
    }

    if (status && String(status).trim() !== '' && status !== 'All') {
      conditions.push({ status: String(status).trim() });
    }

    if (delayedOnly === 'true' || delayedOnly === '1') {
      const today = getTodayUtcDay();
      conditions.push({
        $or: [
          { status: 'Delayed' },
          {
            status: { $ne: 'Cancelled' },
            actualDeliveryDate: { $ne: null },
            $expr: { $gt: ['$actualDeliveryDate', '$promisedDeliveryDate'] },
          },
          {
            status: 'Pending',
            actualDeliveryDate: null,
            promisedDeliveryDate: { $lt: today },
          },
        ],
      });
    }

    const query = conditions.length > 0 ? { $and: conditions } : {};
    const pos = await PurchaseOrder.find(query).sort({ orderDate: -1, createdAt: -1 });

    res.json({
      success: true,
      count: pos.length,
      data: pos,
    });
  } catch (err) {
    next(err);
  }
}

export async function getPOById(req, res, next) {
  try {
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) {
      return next(new AppError('Purchase Order not found', 404, 'NOT_FOUND'));
    }
    return res.json({
      success: true,
      data: po,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createPO(req, res, next) {
  try {
    const po = await PurchaseOrder.create(req.validatedBody);
    return res.status(201).json({
      success: true,
      data: po,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updatePO(req, res, next) {
  try {
    const existing = await PurchaseOrder.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Purchase Order not found', 404, 'NOT_FOUND'));
    }

    const merged = {
      poNumber: req.validatedBody.poNumber ?? existing.poNumber,
      supplierName: req.validatedBody.supplierName ?? existing.supplierName,
      itemDescription: req.validatedBody.itemDescription ?? existing.itemDescription,
      orderValue: req.validatedBody.orderValue ?? existing.orderValue,
      orderDate: req.validatedBody.orderDate ?? existing.orderDate,
      promisedDeliveryDate: req.validatedBody.promisedDeliveryDate ?? existing.promisedDeliveryDate,
      actualDeliveryDate:
        'actualDeliveryDate' in req.validatedBody
          ? req.validatedBody.actualDeliveryDate
          : existing.actualDeliveryDate,
      status: req.validatedBody.status ?? existing.status,
      notes: 'notes' in req.validatedBody ? req.validatedBody.notes : existing.notes,
    };

    const validation = mergedPOValidationSchema.safeParse(merged);
    if (!validation.success) {
      return next(validation.error);
    }

    Object.assign(existing, validation.data);
    await existing.save();

    return res.json({
      success: true,
      data: existing,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deletePO(req, res, next) {
  try {
    const deleted = await PurchaseOrder.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return next(new AppError('Purchase Order not found', 404, 'NOT_FOUND'));
    }
    return res.json({
      success: true,
      message: 'Purchase Order deleted successfully',
      data: { id: deleted._id, poNumber: deleted.poNumber },
    });
  } catch (err) {
    return next(err);
  }
}
