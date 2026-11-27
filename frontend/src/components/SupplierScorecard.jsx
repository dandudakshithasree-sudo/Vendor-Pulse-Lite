import { useMemo, useState } from 'react';
import { ArrowUpDown, Building2, Filter, Info, ShieldAlert } from 'lucide-react';
import { SupplierRiskBadge } from './StatusBadge.jsx';
import { formatINR } from '../utils/formatters.js';

export default function SupplierScorecard({
  suppliers = [],
  loading,
  selectedSupplier,
  onSelectSupplier,
}) {
  const [sortBy, setSortBy] = useState('otdRate');
  const [sortDir, setSortDir] = useState('desc');

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir(column === 'supplierName' || column === 'avgDelayDays' ? 'asc' : 'desc');
    }
  };

  const sortedSuppliers = useMemo(() => {
    const copy = [...suppliers];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'supplierName') {
        cmp = a.supplierName.localeCompare(b.supplierName);
      } else if (sortBy === 'totalOrders') {
        cmp = a.totalOrders - b.totalOrders;
      } else if (sortBy === 'avgDelayDays') {
        cmp = a.avgDelayDays - b.avgDelayDays;
      } else {
        // otdRate (nulls last)
        if (a.otdRate === null && b.otdRate === null) cmp = 0;
        else if (a.otdRate === null) return 1;
        else if (b.otdRate === null) return -1;
        else cmp = a.otdRate - b.otdRate;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [suppliers, sortBy, sortDir]);

  return (
    <section
      id="scorecard"
      className="rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">
              Supplier Performance Scorecard
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {suppliers.length} vendors
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Ranked by On-Time Delivery (OTD) %, average delay, and recurring delay risk rules. Click a supplier to filter POs.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Info className="h-4 w-4 shrink-0 text-slate-400" />
          <span>Flagged if OTD &lt; 75% (&ge;2 done), &ge;2 consecutive late, or &ge;3 late</span>
        </div>
      </div>

      {loading && suppliers.length === 0 ? (
        <div className="space-y-3 p-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : suppliers.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <Building2 className="h-10 w-10 text-slate-300" />
          <p className="mt-2 text-sm font-semibold text-slate-700">No supplier analytics yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Create your first Purchase Order to start tracking supplier OTD performance.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort('supplierName')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Supplier <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort('otdRate')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      OTD % <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort('totalOrders')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Orders (On-Time / Late) <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleSort('avgDelayDays')}
                      className="inline-flex items-center gap-1 hover:text-slate-800"
                    >
                      Avg Delay <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </th>
                  <th className="px-4 py-3.5">Total Value</th>
                  <th className="px-5 py-3.5">Status &amp; Risk Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {sortedSuppliers.map((s) => {
                  const isSelected = selectedSupplier === s.supplierName;
                  const otdText = s.otdRate !== null ? `${s.otdRate}%` : '—';
                  const otdColor =
                    s.otdRate === null
                      ? 'text-slate-500'
                      : s.otdRate >= 85
                        ? 'text-emerald-700'
                        : s.otdRate >= 75
                          ? 'text-amber-700'
                          : 'text-rose-700';

                  return (
                    <tr
                      key={s.supplierName}
                      onClick={() =>
                        onSelectSupplier(isSelected ? 'All' : s.supplierName)
                      }
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-indigo-50/70'
                          : s.isFlagged
                            ? 'bg-rose-50/20 hover:bg-rose-50/40'
                            : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{s.supplierName}</span>
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                              <Filter className="h-2.5 w-2.5" /> Filtered
                            </span>
                          )}
                        </div>
                        {s.overduePendingOrders > 0 && (
                          <p className="mt-0.5 text-xs font-medium text-rose-600">
                            {s.overduePendingOrders} open overdue PO{s.overduePendingOrders > 1 ? 's' : ''}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2.5">
                          <span className={`text-base font-bold ${otdColor}`}>{otdText}</span>
                          {s.otdRate !== null && (
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${
                                  s.otdRate >= 85
                                    ? 'bg-emerald-500'
                                    : s.otdRate >= 75
                                      ? 'bg-amber-500'
                                      : 'bg-rose-500'
                                }`}
                                style={{ width: `${s.otdRate}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <div className="text-slate-900 font-medium">
                          {s.totalOrders} total{' '}
                          <span className="text-xs font-normal text-slate-500">
                            ({s.completedOrders} completed)
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-xs">
                          <span className="text-emerald-700 font-medium">{s.onTimeCount} on-time</span>
                          <span className="text-slate-300">&bull;</span>
                          <span className={s.lateCount > 0 ? 'text-rose-600 font-medium' : 'text-slate-500'}>
                            {s.lateCount} late
                          </span>
                          {s.maxConsecutiveLate >= 2 && (
                            <>
                              <span className="text-slate-300">&bull;</span>
                              <span className="text-rose-600 font-medium">
                                {s.maxConsecutiveLate} streak
                              </span>
                            </>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`font-semibold ${
                            s.avgDelayDays > 0 ? 'text-amber-700' : 'text-slate-600'
                          }`}
                        >
                          {s.avgDelayDays > 0 ? `${s.avgDelayDays} days` : '0 days'}
                        </span>
                      </td>

                      <td className="px-4 py-4 font-medium text-slate-700">
                        {formatINR(s.totalOrderValue)}
                      </td>

                      <td className="px-5 py-4">
                        <SupplierRiskBadge riskStatus={s.riskStatus} />
                        {s.flagReasons?.length > 0 && (
                          <p className="mt-1.5 flex items-start gap-1 text-xs text-rose-700">
                            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{s.flagReasons[0]}</span>
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {sortedSuppliers.map((s) => {
              const isSelected = selectedSupplier === s.supplierName;
              return (
                <div
                  key={s.supplierName}
                  onClick={() => onSelectSupplier(isSelected ? 'All' : s.supplierName)}
                  className={`cursor-pointer p-4 transition ${
                    isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">{s.supplierName}</p>
                      <p className="text-xs text-slate-500">
                        {s.totalOrders} orders &bull; {formatINR(s.totalOrderValue)}
                      </p>
                    </div>
                    <SupplierRiskBadge riskStatus={s.riskStatus} />
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center text-xs">
                    <div>
                      <p className="text-slate-500">OTD Rate</p>
                      <p className="mt-0.5 font-bold text-slate-900">
                        {s.otdRate !== null ? `${s.otdRate}%` : '—'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">On-Time / Late</p>
                      <p className="mt-0.5 font-bold text-slate-900">
                        {s.onTimeCount} / {s.lateCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Avg Delay</p>
                      <p className="mt-0.5 font-bold text-slate-900">{s.avgDelayDays}d</p>
                    </div>
                  </div>

                  {s.flagReasons?.length > 0 && (
                    <p className="mt-2 text-xs text-rose-700">{s.reason}</p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
