import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { diffCalendarDays, getTodayInputDate, toInputDateValue } from '../utils/formatters.js';

const STATUS_OPTIONS = ['Pending', 'Delivered', 'Delayed', 'Cancelled'];

function buildInitialForm(initialPO) {
  if (!initialPO) {
    const today = getTodayInputDate();
    return {
      poNumber: '',
      supplierName: '',
      itemDescription: '',
      orderValue: '',
      orderDate: today,
      promisedDeliveryDate: '',
      actualDeliveryDate: '',
      status: 'Pending',
      notes: '',
    };
  }

  return {
    poNumber: initialPO.poNumber || '',
    supplierName: initialPO.supplierName || '',
    itemDescription: initialPO.itemDescription || '',
    orderValue: initialPO.orderValue ?? '',
    orderDate: toInputDateValue(initialPO.orderDate),
    promisedDeliveryDate: toInputDateValue(initialPO.promisedDeliveryDate),
    actualDeliveryDate: toInputDateValue(initialPO.actualDeliveryDate),
    status: initialPO.status || 'Pending',
    notes: initialPO.notes || '',
  };
}

export default function POFormModal({
  isOpen,
  initialPO,
  existingSuppliers = [],
  submitting,
  serverError,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(() => buildInitialForm(initialPO));
  const [errors, setErrors] = useState({});

  const isEditing = Boolean(initialPO?._id);

  useEffect(() => {
    if (isOpen) {
      setForm(buildInitialForm(initialPO));
      setErrors({});
    }
  }, [isOpen, initialPO]);

  if (!isOpen) return null;

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = () => {
    const nextErrors = {};

    if (!form.poNumber.trim() || form.poNumber.trim().length < 2) {
      nextErrors.poNumber = 'PO Number must be at least 2 characters.';
    }
    if (!form.supplierName.trim() || form.supplierName.trim().length < 2) {
      nextErrors.supplierName = 'Supplier Name must be at least 2 characters.';
    }
    if (!form.itemDescription.trim() || form.itemDescription.trim().length < 2) {
      nextErrors.itemDescription = 'Item description is required.';
    }
    if (form.orderValue === '' || Number.isNaN(Number(form.orderValue)) || Number(form.orderValue) < 0) {
      nextErrors.orderValue = 'Order value must be a valid non-negative number.';
    }
    if (!form.orderDate) {
      nextErrors.orderDate = 'Order date is required.';
    }
    if (!form.promisedDeliveryDate) {
      nextErrors.promisedDeliveryDate = 'Promised delivery date is required.';
    } else if (form.orderDate && diffCalendarDays(form.promisedDeliveryDate, form.orderDate) < 0) {
      nextErrors.promisedDeliveryDate = 'Promised delivery date cannot be before order date.';
    }

    if (form.status === 'Delivered' && !form.actualDeliveryDate) {
      nextErrors.actualDeliveryDate = 'Actual delivery date is required when status is Delivered.';
    }

    if (form.actualDeliveryDate && form.orderDate) {
      if (diffCalendarDays(form.actualDeliveryDate, form.orderDate) < 0) {
        nextErrors.actualDeliveryDate = 'Actual delivery date cannot be before order date.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      poNumber: form.poNumber.trim().toUpperCase(),
      supplierName: form.supplierName.trim().replace(/\s+/g, ' '),
      itemDescription: form.itemDescription.trim(),
      orderValue: Number(form.orderValue),
      orderDate: form.orderDate,
      promisedDeliveryDate: form.promisedDeliveryDate,
      actualDeliveryDate: form.actualDeliveryDate ? form.actualDeliveryDate : null,
      status: form.status,
      notes: form.notes.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="po-modal-title"
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h3 id="po-modal-title" className="text-lg font-bold text-slate-900">
              {isEditing ? `Edit Purchase Order (${initialPO.poNumber})` : 'Create Purchase Order'}
            </h3>
            <p className="text-xs text-slate-500">
              {isEditing
                ? 'Update order details, delivery timeline, or receipt status.'
                : 'Log a new PO to track supplier delivery performance.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
          {serverError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {serverError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                PO Number *
              </label>
              <input
                type="text"
                value={form.poNumber}
                onChange={(e) => updateField('poNumber', e.target.value)}
                placeholder="e.g., PO-2026-125"
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm font-mono uppercase focus:outline-none focus:ring-2 ${
                  errors.poNumber
                    ? 'border-rose-400 focus:ring-rose-500/20'
                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              {errors.poNumber && <p className="mt-1 text-xs text-rose-600">{errors.poNumber}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Supplier Name *
              </label>
              <input
                type="text"
                list="supplier-suggestions"
                value={form.supplierName}
                onChange={(e) => updateField('supplierName', e.target.value)}
                placeholder="e.g., Bharat Precision Components Pvt Ltd"
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  errors.supplierName
                    ? 'border-rose-400 focus:ring-rose-500/20'
                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              <datalist id="supplier-suggestions">
                {existingSuppliers.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              {errors.supplierName && (
                <p className="mt-1 text-xs text-rose-600">{errors.supplierName}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Item Description *
            </label>
            <input
              type="text"
              value={form.itemDescription}
              onChange={(e) => updateField('itemDescription', e.target.value)}
              placeholder="e.g., CNC Machined SS316L Flanges (200 units)"
              className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                errors.itemDescription
                  ? 'border-rose-400 focus:ring-rose-500/20'
                  : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
              }`}
            />
            {errors.itemDescription && (
              <p className="mt-1 text-xs text-rose-600">{errors.itemDescription}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Order Value (₹ INR) *
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.orderValue}
                onChange={(e) => updateField('orderValue', e.target.value)}
                placeholder="150000"
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  errors.orderValue
                    ? 'border-rose-400 focus:ring-rose-500/20'
                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              {errors.orderValue && (
                <p className="mt-1 text-xs text-rose-600">{errors.orderValue}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Status *
              </label>
              <select
                value={form.status}
                onChange={(e) => updateField('status', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Order Date *
              </label>
              <input
                type="date"
                value={form.orderDate}
                onChange={(e) => updateField('orderDate', e.target.value)}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  errors.orderDate
                    ? 'border-rose-400 focus:ring-rose-500/20'
                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              {errors.orderDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.orderDate}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Promised Delivery *
              </label>
              <input
                type="date"
                value={form.promisedDeliveryDate}
                onChange={(e) => updateField('promisedDeliveryDate', e.target.value)}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  errors.promisedDeliveryDate
                    ? 'border-rose-400 focus:ring-rose-500/20'
                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              {errors.promisedDeliveryDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.promisedDeliveryDate}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Actual Delivery {form.status === 'Delivered' ? '*' : '(Optional)'}
              </label>
              <input
                type="date"
                value={form.actualDeliveryDate}
                onChange={(e) => updateField('actualDeliveryDate', e.target.value)}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  errors.actualDeliveryDate
                    ? 'border-rose-400 focus:ring-rose-500/20'
                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
              />
              {errors.actualDeliveryDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.actualDeliveryDate}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Logistics carrier, QC inspection notes, or delay reason..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Purchase Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
