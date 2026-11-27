import { AlertTriangle, CheckCircle2, Clock, PackageCheck, ShieldAlert } from 'lucide-react';

function KPICardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 rounded bg-slate-200" />
        <div className="h-9 w-9 rounded-xl bg-slate-200" />
      </div>
      <div className="mt-4 h-8 w-20 rounded bg-slate-200" />
      <div className="mt-2 h-3.5 w-36 rounded bg-slate-100" />
    </div>
  );
}

export default function DashboardKPIs({ summary, loading, onFilterOverdue, onJumpToFlagged }) {
  if (loading && !summary) {
    return (
      <section id="kpis" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <KPICardSkeleton key={i} />
        ))}
      </section>
    );
  }

  const totalPOs = summary?.totalPOs ?? 0;
  const overallOtdRate = summary?.overallOtdRate;
  const totalCompletedOrders = summary?.totalCompletedOrders ?? 0;
  const totalOnTimeOrders = summary?.totalOnTimeOrders ?? 0;
  const activeOverdueOrders = summary?.activeOverdueOrders ?? 0;
  const activePendingOrders = summary?.activePendingOrders ?? 0;
  const flaggedSuppliersCount = summary?.flaggedSuppliersCount ?? 0;
  const totalSuppliersCount = summary?.totalSuppliersCount ?? 0;

  const otdColor =
    overallOtdRate === null || overallOtdRate === undefined
      ? 'text-slate-800'
      : overallOtdRate >= 85
        ? 'text-emerald-600'
        : overallOtdRate >= 75
          ? 'text-amber-600'
          : 'text-rose-600';

  const otdBarColor =
    overallOtdRate === null || overallOtdRate === undefined
      ? 'bg-slate-300'
      : overallOtdRate >= 85
        ? 'bg-emerald-500'
        : overallOtdRate >= 75
          ? 'bg-amber-500'
          : 'bg-rose-500';

  return (
    <section id="kpis" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Total Purchase Orders */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500">Total Purchase Orders</span>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <PackageCheck className="h-5 w-5" />
          </span>
        </div>
        <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{totalPOs}</p>
        <p className="mt-1.5 text-xs text-slate-500">
          {totalCompletedOrders} completed &bull; {activePendingOrders} open
        </p>
      </div>

      {/* Overall OTD Rate */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500">Overall OTD Rate</span>
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </span>
        </div>
        <p className={`mt-3 text-3xl font-bold tracking-tight ${otdColor}`}>
          {overallOtdRate !== null && overallOtdRate !== undefined ? `${overallOtdRate}%` : 'N/A'}
        </p>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${otdBarColor}`}
            style={{ width: `${overallOtdRate ?? 0}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          {totalOnTimeOrders} of {totalCompletedOrders} completed on time
        </p>
      </div>

      {/* Active Overdue / Pending Orders */}
      <button
        type="button"
        onClick={onFilterOverdue}
        className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:border-amber-300 hover:shadow-sm"
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500">Active Overdue / Pending</span>
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              activeOverdueOrders > 0
                ? 'bg-amber-50 text-amber-600'
                : 'bg-sky-50 text-sky-600'
            }`}
          >
            {activeOverdueOrders > 0 ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <Clock className="h-5 w-5" />
            )}
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <p
            className={`text-3xl font-bold tracking-tight ${
              activeOverdueOrders > 0 ? 'text-amber-600' : 'text-slate-900'
            }`}
          >
            {activeOverdueOrders}
          </p>
          <span className="text-xs font-medium text-slate-500">
            overdue / {activePendingOrders} open
          </span>
        </div>
        <p className="mt-1.5 text-xs text-indigo-600 group-hover:underline">
          Click to view delayed &amp; overdue POs
        </p>
      </button>

      {/* Flagged High-Risk Suppliers */}
      <button
        type="button"
        onClick={onJumpToFlagged}
        className={`group rounded-2xl border p-5 text-left shadow-xs transition hover:shadow-sm ${
          flaggedSuppliersCount > 0
            ? 'border-rose-200 bg-rose-50/40 hover:border-rose-300'
            : 'border-slate-200 bg-white hover:border-slate-300'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-600">Flagged High-Risk Suppliers</span>
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              flaggedSuppliersCount > 0
                ? 'bg-rose-100 text-rose-600'
                : 'bg-emerald-50 text-emerald-600'
            }`}
          >
            <ShieldAlert className="h-5 w-5" />
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <p
            className={`text-3xl font-bold tracking-tight ${
              flaggedSuppliersCount > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {flaggedSuppliersCount}
          </p>
          <span className="text-xs font-medium text-slate-500">
            of {totalSuppliersCount} suppliers
          </span>
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          {flaggedSuppliersCount > 0
            ? 'Recurring delays detected — click to inspect'
            : 'All suppliers within OTD thresholds'}
        </p>
      </button>
    </section>
  );
}
