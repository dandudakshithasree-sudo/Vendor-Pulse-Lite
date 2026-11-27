import { AlertTriangle, CheckCircle2, Clock, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';

export function POStatusBadge({ status, isOverdue, isOnTime, delayDays }) {
  if (status === 'Cancelled') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20">
        <XCircle className="h-3.5 w-3.5" />
        Cancelled
      </span>
    );
  }

  if (status === 'Delivered') {
    if (isOnTime === false) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
          Delivered Late ({delayDays}d)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
        Delivered On-Time
      </span>
    );
  }

  if (status === 'Delayed' || isOverdue) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
        <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
        {isOverdue && delayDays > 0 ? `Overdue (${delayDays}d)` : 'Delayed'}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-700 ring-1 ring-inset ring-sky-600/20">
      <Clock className="h-3.5 w-3.5 text-sky-600" />
      Pending
    </span>
  );
}

export function SupplierRiskBadge({ riskStatus }) {
  if (riskStatus === 'Recurring Delay') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/25">
        <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
        Recurring Delay
      </span>
    );
  }

  if (riskStatus === 'Watchlist') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/25">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
        Watchlist
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/25">
      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
      Healthy
    </span>
  );
}
