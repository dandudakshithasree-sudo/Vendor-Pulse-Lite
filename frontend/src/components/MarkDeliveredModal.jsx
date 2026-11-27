import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import {
  diffCalendarDays,
  formatDate,
  getTodayInputDate,
  toInputDateValue,
} from '../utils/formatters.js';

export default function MarkDeliveredModal({ po, submitting, onClose, onConfirm }) {
  const [actualDate, setActualDate] = useState(getTodayInputDate());
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (po) {
      setActualDate(toInputDateValue(po.actualDeliveryDate) || getTodayInputDate());
      setNotes(po.notes || '');
      setError('');
    }
  }, [po]);

  if (!po) return null;

  const orderDateStr = toInputDateValue(po.orderDate);
  const promisedStr = toInputDateValue(po.promisedDeliveryDate);
  const delayPreview = actualDate && promisedStr ? diffCalendarDays(actualDate, promisedStr) : 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!actualDate) {
      setError('Please select the actual delivery date.');
      return;
    }
    if (orderDateStr && diffCalendarDays(actualDate, orderDateStr) < 0) {
      setError('Actual delivery date cannot be before the order date.');
      return;
    }

    onConfirm(po._id, {
      status: 'Delivered',
      actualDeliveryDate: actualDate,
      notes: notes.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Record Delivery Receipt</h3>
            <p className="text-xs text-slate-500">
              {po.poNumber} &bull; {po.supplierName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Order Date:</span>
              <span className="font-semibold text-slate-800">{formatDate(po.orderDate)}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span>Promised Delivery:</span>
              <span className="font-semibold text-slate-800">
                {formatDate(po.promisedDeliveryDate)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Actual Delivery Date *
            </label>
            <input
              type="date"
              value={actualDate}
              onChange={(e) => {
                setActualDate(e.target.value);
                setError('');
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
          </div>

          {actualDate && !error && (
            <div
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
                delayPreview <= 0
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-amber-50 text-amber-800'
              }`}
            >
              {delayPreview <= 0 ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    Will be recorded as <strong>On-Time</strong>
                    {delayPreview < 0 ? ` (${Math.abs(delayPreview)}d early)` : ' (on promised date)'}.
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Will be recorded as <strong>Late by {delayPreview} day{delayPreview === 1 ? '' : 's'}</strong>.
                  </span>
                </>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Receipt Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Receiving dock remarks..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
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
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Confirm Delivery'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
