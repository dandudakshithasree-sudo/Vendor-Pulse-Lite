import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Edit3,
  FilterX,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { POStatusBadge } from './StatusBadge.jsx';
import { formatDate, formatINR } from '../utils/formatters.js';

export default function POTable({
  pos = [],
  suppliers = [],
  loading,
  filters,
  onFiltersChange,
  onClearFilters,
  onCreatePO,
  onEditPO,
  onMarkDelivered,
  onDeletePO,
}) {
  const hasActiveFilters =
    Boolean(filters.search?.trim()) ||
    filters.supplier !== 'All' ||
    filters.status !== 'All' ||
    filters.delayedOnly;

  const renderDeliveryTiming = (po) => {
    if (po.status === 'Cancelled') {
      return <span className="text-xs text-slate-400">Order cancelled</span>;
    }

    if (po.actualDeliveryDate) {
      return po.isOnTime ? (
        <span className="text-xs font-medium text-emerald-700">
          On time {po.delayDays === 0 ? '' : ''}
        </span>
      ) : (
        <span className="text-xs font-semibold text-amber-700">
          +{po.delayDays} day{po.delayDays === 1 ? '' : 's'} late
        </span>
      );
    }

    if (po.isOverdue) {
      return (
        <span className="text-xs font-semibold text-rose-600">
          Overdue by {po.delayDays} day{po.delayDays === 1 ? '' : 's'}
        </span>
      );
    }

    return <span className="text-xs text-slate-500">Awaiting delivery</span>;
  };

  return (
    <section
      id="purchase-orders"
      className="rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      {/* Header & Filter Controls */}
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900 sm:text-lg">Purchase Orders</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                {pos.length} shown
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Track promised vs. actual delivery dates, log receipts, and flag late shipments.
            </p>
          </div>

          <button
            type="button"
            onClick={onCreatePO}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 sm:self-auto"
          >
            <Plus className="h-4 w-4" />
            Log Purchase Order
          </button>
        </div>

        {/* Search & Filters */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFiltersChange({ search: e.target.value })}
              placeholder="Search PO #, supplier, or item..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label="Filter by Supplier"
              value={filters.supplier}
              onChange={(e) => onFiltersChange({ supplier: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Suppliers</option>
              {suppliers.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by Status"
              value={filters.status}
              onChange={(e) => onFiltersChange({ status: e.target.value })}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Delivered">Delivered</option>
              <option value="Delayed">Delayed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="flex items-center gap-2 lg:col-span-3">
            <button
              type="button"
              onClick={() => onFiltersChange({ delayedOnly: !filters.delayedOnly })}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                filters.delayedOnly
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
              Delayed Only
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                title="Clear all filters"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                <FilterX className="h-4 w-4" />
                <span className="hidden xl:inline">Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && pos.length === 0 ? (
        <div className="space-y-3 p-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : pos.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <ClipboardList className="h-11 w-11 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            {hasActiveFilters ? 'No Purchase Orders match your filters' : 'No Purchase Orders found'}
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            {hasActiveFilters
              ? 'Try clearing or adjusting your search query, supplier filter, or status filter.'
              : 'Get started by logging a new Purchase Order to track delivery timelines.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FilterX className="h-4 w-4" />
              Reset Filters
            </button>
          ) : (
            <button
              type="button"
              onClick={onCreatePO}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              New Purchase Order
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">PO # &amp; Order Date</th>
                  <th className="px-4 py-3.5">Supplier &amp; Item</th>
                  <th className="px-4 py-3.5">Order Value</th>
                  <th className="px-4 py-3.5">Promised vs. Actual</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {pos.map((po) => {
                  const canMarkDelivered =
                    po.status === 'Pending' || (po.status === 'Delayed' && !po.actualDeliveryDate);

                  return (
                    <tr key={po._id} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-5 py-4 align-top">
                        <p className="font-mono text-sm font-semibold text-slate-900">
                          {po.poNumber}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Ordered {formatDate(po.orderDate)}
                        </p>
                      </td>

                      <td className="max-w-xs px-4 py-4 align-top">
                        <p className="font-semibold text-slate-900">{po.supplierName}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                          {po.itemDescription}
                        </p>
                        {po.notes && (
                          <p className="mt-1 line-clamp-1 text-[11px] italic text-slate-400">
                            Note: {po.notes}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 align-top font-semibold text-slate-800">
                        {formatINR(po.orderValue)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 align-top">
                        <div className="text-xs text-slate-700">
                          <span className="text-slate-400">Promised: </span>
                          <span className="font-medium">{formatDate(po.promisedDeliveryDate)}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-700">
                          <span className="text-slate-400">Actual: </span>
                          <span className="font-medium">
                            {po.actualDeliveryDate ? formatDate(po.actualDeliveryDate) : '—'}
                          </span>
                        </div>
                        <div className="mt-1">{renderDeliveryTiming(po)}</div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 align-top">
                        <POStatusBadge
                          status={po.status}
                          isOverdue={po.isOverdue}
                          isOnTime={po.isOnTime}
                          delayDays={po.delayDays}
                        />
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-right align-top">
                        <div className="inline-flex items-center gap-1.5">
                          {canMarkDelivered && (
                            <button
                              type="button"
                              onClick={() => onMarkDelivered(po)}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                              title="Log Actual Delivery Date"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Mark Delivered
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditPO(po)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                            title="Edit PO"
                            aria-label={`Edit ${po.poNumber}`}
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePO(po)}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete PO"
                            aria-label={`Delete ${po.poNumber}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet Card View */}
          <div className="divide-y divide-slate-100 lg:hidden">
            {pos.map((po) => {
              const canMarkDelivered =
                po.status === 'Pending' || (po.status === 'Delayed' && !po.actualDeliveryDate);

              return (
                <div key={po._id} className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900">
                          {po.poNumber}
                        </span>
                        <span className="text-xs text-slate-500">{formatDate(po.orderDate)}</span>
                      </div>
                      <p className="mt-0.5 font-semibold text-slate-800">{po.supplierName}</p>
                    </div>
                    <POStatusBadge
                      status={po.status}
                      isOverdue={po.isOverdue}
                      isOnTime={po.isOnTime}
                      delayDays={po.delayDays}
                    />
                  </div>

                  <p className="mt-2 text-xs text-slate-600">{po.itemDescription}</p>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                    <div>
                      <p className="text-slate-400">Order Value</p>
                      <p className="mt-0.5 font-semibold text-slate-900">
                        {formatINR(po.orderValue)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Promised</p>
                      <p className="mt-0.5 font-medium text-slate-800">
                        {formatDate(po.promisedDeliveryDate)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Actual</p>
                      <p className="mt-0.5 font-medium text-slate-800">
                        {po.actualDeliveryDate ? formatDate(po.actualDeliveryDate) : '—'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div>{renderDeliveryTiming(po)}</div>
                    <div className="flex items-center gap-2">
                      {canMarkDelivered && (
                        <button
                          type="button"
                          onClick={() => onMarkDelivered(po)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Delivered
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditPO(po)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeletePO(po)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
