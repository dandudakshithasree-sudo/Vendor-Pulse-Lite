import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api';

const apiClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

export function extractApiError(err) {
  const payload = err?.response?.data;
  if (payload?.error) {
    return {
      code: payload.error.code || 'API_ERROR',
      message: payload.error.message || 'Request failed',
      details: Array.isArray(payload.error.details) ? payload.error.details : [],
    };
  }
  return {
    code: 'NETWORK_ERROR',
    message: err?.message || 'Unable to connect to the server',
    details: [],
  };
}

export async function fetchPOs(params = {}) {
  const cleanParams = {};
  if (params.search?.trim()) cleanParams.search = params.search.trim();
  if (params.supplier && params.supplier !== 'All') cleanParams.supplier = params.supplier;
  if (params.status && params.status !== 'All') cleanParams.status = params.status;
  if (params.delayedOnly) cleanParams.delayedOnly = 'true';

  const { data } = await apiClient.get('/pos', { params: cleanParams });
  return data;
}

export async function createPO(payload) {
  const { data } = await apiClient.post('/pos', payload);
  return data;
}

export async function updatePO(id, payload) {
  const { data } = await apiClient.put(`/pos/${id}`, payload);
  return data;
}

export async function deletePO(id) {
  const { data } = await apiClient.delete(`/pos/${id}`);
  return data;
}

export async function fetchSupplierAnalytics() {
  const { data } = await apiClient.get('/analytics/suppliers');
  return data;
}

export default apiClient;
