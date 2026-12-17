import api from '../../api/client';

// Role 4 — Admin BI & Analytics API helpers (see docs/API_CONTRACT.md §7).

export const getOverview = (days = 30) => api.get('/admin/bi/overview', { params: { days } }).then((r) => r.data);

export const getRevenueSeries = (days = 30) =>
  api.get('/admin/bi/revenue-series', { params: { days } }).then((r) => r.data);

export const getLowStock = (threshold = 5) =>
  api.get('/admin/bi/low-stock', { params: { threshold } }).then((r) => r.data);

export const listOrders = (params = {}) => api.get('/admin/orders', { params }).then((r) => r.data);

export const updateOrder = (orderId, body) => api.patch(`/admin/orders/${orderId}`, body).then((r) => r.data);

export async function downloadOrdersCsv(params = {}) {
  const response = await api.get('/admin/orders/export.csv', { params, responseType: 'blob' });
  const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'playgrid_orders.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

export const listReturns = (params = {}) => api.get('/admin/returns', { params }).then((r) => r.data);

export const updateReturn = (returnId, body) => api.patch(`/admin/returns/${returnId}`, body).then((r) => r.data);

export const getSearchGaps = (limit = 20) => api.get('/admin/bi/search-gaps', { params: { limit } }).then((r) => r.data);

export const getRecommendationLogs = (limit = 50) =>
  api.get('/admin/bi/recommendation-logs', { params: { limit } }).then((r) => r.data);

export const listAdminProducts = (params = {}) => api.get('/admin/products', { params }).then((r) => r.data);

export const updateAdminProduct = (productId, body) =>
  api.patch(`/admin/products/${productId}`, body).then((r) => r.data);

export const listTradeIns = (params = {}) => api.get('/admin/trade-ins', { params }).then((r) => r.data);

export const reviewTradeIn = (quoteId, body) => api.patch(`/admin/trade-ins/${quoteId}`, body).then((r) => r.data);

export const postRecommendations = (body) => api.post('/recommendations', body).then((r) => r.data);

export function apiErrorMessage(err, fallback = 'Request failed.') {
  if (!err?.response) return 'API unreachable — is the backend running on port 8000?';
  const detail = err.response.data?.detail;
  if (typeof detail === 'string') return detail;
  if (detail?.message) return detail.message;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  return fallback;
}
