import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createPO,
  deletePO,
  extractApiError,
  fetchPOs,
  fetchSupplierAnalytics,
  updatePO,
} from './api/client.js';
import Navbar from './components/Navbar.jsx';
import DashboardKPIs from './components/DashboardKPIs.jsx';
import SupplierScorecard from './components/SupplierScorecard.jsx';
import POTable from './components/POTable.jsx';
import POFormModal from './components/POFormModal.jsx';
import MarkDeliveredModal from './components/MarkDeliveredModal.jsx';
import ConfirmDeleteModal from './components/ConfirmDeleteModal.jsx';
import ToastContainer from './components/ToastContainer.jsx';

const DEFAULT_FILTERS = {
  search: '',
  supplier: 'All',
  status: 'All',
  delayedOnly: false,
};

export default function App() {
  const [pos, setPos] = useState([]);
  const [analytics, setAnalytics] = useState({ summary: null, suppliers: [] });
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [loadingPOs, setLoadingPOs] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingPO, setEditingPO] = useState(null);
  const [formServerError, setFormServerError] = useState('');
  const [submittingForm, setSubmittingForm] = useState(false);

  const [markingPO, setMarkingPO] = useState(null);
  const [submittingDelivery, setSubmittingDelivery] = useState(false);

  const [deletingPO, setDeletingPO] = useState(null);
  const [submittingDelete, setSubmittingDelete] = useState(false);

  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((type, title, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const res = await fetchSupplierAnalytics();
      setAnalytics({
        summary: res.summary,
        suppliers: res.suppliers || [],
      });
    } catch (err) {
      const parsed = extractApiError(err);
      addToast('error', 'Analytics Error', parsed.message);
    } finally {
      setLoadingAnalytics(false);
    }
  }, [addToast]);

  const loadPOs = useCallback(
    async (activeFilters) => {
      setLoadingPOs(true);
      try {
        const res = await fetchPOs(activeFilters);
        setPos(res.data || []);
      } catch (err) {
        const parsed = extractApiError(err);
        addToast('error', 'Failed to Load POs', parsed.message);
      } finally {
        setLoadingPOs(false);
      }
    },
    [addToast]
  );

  // Load analytics on mount
  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  // Debounce search slightly, reload POs when filters change
  useEffect(() => {
    const timer = setTimeout(() => {
      loadPOs(filters);
    }, 180);
    return () => clearTimeout(timer);
  }, [filters, loadPOs]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadAnalytics(), loadPOs(filters)]);
  }, [loadAnalytics, loadPOs, filters]);

  const supplierNames = useMemo(() => {
    return analytics.suppliers.map((s) => s.supplierName).sort((a, b) => a.localeCompare(b));
  }, [analytics.suppliers]);

  const handleFiltersChange = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleClearFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleOpenCreate = () => {
    setEditingPO(null);
    setFormServerError('');
    setFormModalOpen(true);
  };

  const handleOpenEdit = (po) => {
    setEditingPO(po);
    setFormServerError('');
    setFormModalOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    setSubmittingForm(true);
    setFormServerError('');
    try {
      if (editingPO?._id) {
        await updatePO(editingPO._id, payload);
        addToast('success', 'Purchase Order Updated', `${payload.poNumber} saved successfully.`);
      } else {
        await createPO(payload);
        addToast('success', 'Purchase Order Created', `${payload.poNumber} logged successfully.`);
      }
      setFormModalOpen(false);
      setEditingPO(null);
      await refreshAll();
    } catch (err) {
      const parsed = extractApiError(err);
      setFormServerError(parsed.message);
      addToast('error', 'Save Failed', parsed.message);
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleMarkDeliveredConfirm = async (id, payload) => {
    setSubmittingDelivery(true);
    try {
      const res = await updatePO(id, payload);
      const updated = res.data;
      const timingMsg = updated.isOnTime
        ? 'Recorded as On-Time delivery.'
        : `Recorded as ${updated.delayDays} day(s) late.`;
      addToast('success', `${updated.poNumber} Marked Delivered`, timingMsg);
      setMarkingPO(null);
      await refreshAll();
    } catch (err) {
      const parsed = extractApiError(err);
      addToast('error', 'Delivery Update Failed', parsed.message);
    } finally {
      setSubmittingDelivery(false);
    }
  };

  const handleDeleteConfirm = async (po) => {
    setSubmittingDelete(true);
    try {
      await deletePO(po._id);
      addToast('success', 'Purchase Order Deleted', `${po.poNumber} has been removed.`);
      setDeletingPO(null);
      await refreshAll();
    } catch (err) {
      const parsed = extractApiError(err);
      addToast('error', 'Delete Failed', parsed.message);
    } finally {
      setSubmittingDelete(false);
    }
  };

  const handleFilterOverdue = () => {
    setFilters({ ...DEFAULT_FILTERS, delayedOnly: true });
    document.getElementById('purchase-orders')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleJumpToFlagged = () => {
    document.getElementById('scorecard')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar
        onCreatePO={handleOpenCreate}
        onRefresh={refreshAll}
        isRefreshing={loadingPOs || loadingAnalytics}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <DashboardKPIs
          summary={analytics.summary}
          loading={loadingAnalytics}
          onFilterOverdue={handleFilterOverdue}
          onJumpToFlagged={handleJumpToFlagged}
        />

        <SupplierScorecard
          suppliers={analytics.suppliers}
          loading={loadingAnalytics}
          selectedSupplier={filters.supplier}
          onSelectSupplier={(supplierName) => {
            handleFiltersChange({ supplier: supplierName });
            if (supplierName !== 'All') {
              document.getElementById('purchase-orders')?.scrollIntoView({ behavior: 'smooth' });
            }
          }}
        />

        <POTable
          pos={pos}
          suppliers={supplierNames}
          loading={loadingPOs}
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onClearFilters={handleClearFilters}
          onCreatePO={handleOpenCreate}
          onEditPO={handleOpenEdit}
          onMarkDelivered={(po) => setMarkingPO(po)}
          onDeletePO={(po) => setDeletingPO(po)}
        />
      </main>

      <POFormModal
        isOpen={formModalOpen}
        initialPO={editingPO}
        existingSuppliers={supplierNames}
        submitting={submittingForm}
        serverError={formServerError}
        onClose={() => setFormModalOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <MarkDeliveredModal
        po={markingPO}
        submitting={submittingDelivery}
        onClose={() => setMarkingPO(null)}
        onConfirm={handleMarkDeliveredConfirm}
      />

      <ConfirmDeleteModal
        po={deletingPO}
        deleting={submittingDelete}
        onClose={() => setDeletingPO(null)}
        onConfirm={handleDeleteConfirm}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
