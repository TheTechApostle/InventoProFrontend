import api from './client'

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (slug, email, password) => {
    const tempApi = api.create ? api : api
    return api.post('/auth/login/', { email, password }, {
      headers: { 'X-Tenant-Slug': slug },
    })
  },
  register: (payload) => api.post('/tenants/register/', payload),
  logout: (refresh) => api.post('/auth/logout/', { refresh }),
  me: () => api.get('/auth/me/'),
  updateMe: (data) => api.patch('/auth/me/', data),
  changePassword: (data) => api.post('/auth/change-password/', data),
  refreshToken: (refresh) => api.post('/auth/token/refresh/', { refresh }),

  // Roles
  listRoles: () => api.get('/auth/roles/'),
  permissionsCatalog: () => api.get('/auth/roles/permissions_catalog/'),
  createRole: (data) => api.post('/auth/roles/', data),
  updateRole: (id, data) => api.patch(`/auth/roles/${id}/`, data),
  deleteRole: (id) => api.delete(`/auth/roles/${id}/`),

  // Team
  listTeam: () => api.get('/auth/team/'),
  inviteUser: (data) => api.post('/auth/team/invite/', data),
  updateMemberRole: (id, roleId) => api.patch(`/auth/team/${id}/update_role/`, { role_id: roleId }),
  removeMember: (id) => api.delete(`/auth/team/${id}/remove/`),
}

// ── Tenant ───────────────────────────────────────────────────────────────────
export const tenantApi = {
  get: () => api.get('/tenants/me/'),
  update: (data) => api.patch('/tenants/me/', data),
  getSettings: () => api.get('/tenants/settings/'),
  updateSettings: (data) => api.patch('/tenants/settings/', data),
}

// ── Products ─────────────────────────────────────────────────────────────────
export const productsApi = {
  list: (params) => api.get('/products/', { params }),
  get: (id) => api.get(`/products/${id}/`),
  create: (data) => api.post('/products/', data),
  update: (id, data) => api.patch(`/products/${id}/`, data),
  delete: (id) => api.delete(`/products/${id}/`),
  lowStock: () => api.get('/products/low_stock/'),
  addVariant: (id, data) => api.post(`/products/${id}/add_variant/`, data),

  listCategories: (params) => api.get('/products/categories/', { params }),
  categoryTree: () => api.get('/products/categories/tree/'),
  createCategory: (data) => api.post('/products/categories/', data),
  updateCategory: (id, data) => api.patch(`/products/categories/${id}/`, data),
  deleteCategory: (id) => api.delete(`/products/categories/${id}/`),

  listUnits: () => api.get('/products/units/'),
  createUnit: (data) => api.post('/products/units/', data),
}

// ── Warehouses ───────────────────────────────────────────────────────────────
export const warehousesApi = {
  list: (params) => api.get('/warehouses/warehouses/', { params }),
  create: (data) => api.post('/warehouses/warehouses/', data),
  update: (id, data) => api.patch(`/warehouses/warehouses/${id}/`, data),
  delete: (id) => api.delete(`/warehouses/warehouses/${id}/`),
  listBranches: (params) => api.get('/warehouses/branches/', { params }),
  createBranch: (data) => api.post('/warehouses/branches/', data),
  updateBranch: (id, data) => api.patch(`/warehouses/branches/${id}/`, data),
}

// ── Inventory ────────────────────────────────────────────────────────────────
export const inventoryApi = {
  listStock: (params) => api.get('/inventory/stock/', { params }),
  lowStock: (params) => api.get('/inventory/stock/low_stock/', { params }),
  outOfStock: (params) => api.get('/inventory/stock/out_of_stock/', { params }),
  valuation: () => api.get('/inventory/stock/valuation/'),
  adjustStock: (data) => api.post('/inventory/stock/adjust/', data),
  bulkAdjust: (adjustments) => api.post('/inventory/stock/bulk-adjust/', { adjustments }),

  listMovements: (params) => api.get('/inventory/movements/', { params }),
  movementsSummary: (params) => api.get('/inventory/movements/summary/', { params }),

  listTransfers: (params) => api.get('/inventory/transfers/', { params }),
  getTransfer: (id) => api.get(`/inventory/transfers/${id}/`),
  createTransfer: (data) => api.post('/inventory/transfers/', data),
  confirmTransfer: (id) => api.post(`/inventory/transfers/${id}/confirm/`),
  receiveTransfer: (id, data) => api.post(`/inventory/transfers/${id}/receive/`, data),
  cancelTransfer: (id) => api.post(`/inventory/transfers/${id}/cancel/`),

  listBatches: (params) => api.get('/inventory/batches/', { params }),
  expiringSoon: (days) => api.get('/inventory/batches/expiring_soon/', { params: { days } }),
  createBatch: (data) => api.post('/inventory/batches/', data),

  listSerials: (params) => api.get('/inventory/serials/', { params }),
  searchSerial: (q) => api.get('/inventory/serials/search/', { params: { q } }),
}

// ── Sales ────────────────────────────────────────────────────────────────────
export const salesApi = {
  listOrders: (params) => api.get('/sales/orders/', { params }),
  getOrder: (id) => api.get(`/sales/orders/${id}/`),
  createOrder: (data) => api.post('/sales/orders/', data),
  confirmOrder: (id) => api.post(`/sales/orders/${id}/confirm/`),
  payOrder: (id, data) => api.post(`/sales/orders/${id}/pay/`, data),
  cancelOrder: (id, reason) => api.post(`/sales/orders/${id}/cancel/`, { reason }),
  deliverOrder: (id) => api.post(`/sales/orders/${id}/deliver/`),
  todayOrders: () => api.get('/sales/orders/today/'),

  listCustomers: (params) => api.get('/sales/customers/', { params }),
  getCustomer: (id) => api.get(`/sales/customers/${id}/`),
  createCustomer: (data) => api.post('/sales/customers/', data),
  updateCustomer: (id, data) => api.patch(`/sales/customers/${id}/`, data),
  customerOrders: (id) => api.get(`/sales/customers/${id}/orders/`),
  customerStatement: (id, params) => api.get(`/sales/customers/${id}/statement/`, { params }),

  openPos: (data) => api.post('/sales/pos/open/', data),
  closePos: (id, data) => api.post(`/sales/pos/${id}/close/`, data),
  currentPos: () => api.get('/sales/pos/current/'),
  listPosSessions: (params) => api.get('/sales/pos/', { params }),
}

// ── Purchases ─────────────────────────────────────────────────────────────────
export const purchasesApi = {
  listSuppliers: (params) => api.get('/purchases/suppliers/', { params }),
  createSupplier: (data) => api.post('/purchases/suppliers/', data),
  updateSupplier: (id, data) => api.patch(`/purchases/suppliers/${id}/`, data),
  deleteSupplier: (id) => api.delete(`/purchases/suppliers/${id}/`),

  listOrders: (params) => api.get('/purchases/orders/', { params }),
  getOrder: (id) => api.get(`/purchases/orders/${id}/`),
  createOrder: (data) => api.post('/purchases/orders/', data),
  approveOrder: (id) => api.post(`/purchases/orders/${id}/approve/`),
  receiveOrder: (id, data) => api.post(`/purchases/orders/${id}/receive/`, data),
  cancelOrder: (id) => api.post(`/purchases/orders/${id}/cancel/`),
}

// ── Finance ───────────────────────────────────────────────────────────────────
export const financeApi = {
  listExpenses: (params) => api.get('/finance/expenses/', { params }),
  createExpense: (data) => api.post('/finance/expenses/', data),
  updateExpense: (id, data) => api.patch(`/finance/expenses/${id}/`, data),
  submitExpense: (id) => api.post(`/finance/expenses/${id}/submit/`),
  approveExpense: (id) => api.post(`/finance/expenses/${id}/approve/`),
  expenseSummary: (params) => api.get('/finance/expenses/summary/', { params }),
  listCategories: () => api.get('/finance/categories/'),
  createCategory: (data) => api.post('/finance/categories/', data),
  listTaxRates: () => api.get('/finance/tax-rates/'),
  profitLoss: (params) => api.get('/finance/pl/', { params }),
}

// ── Analytics ─────────────────────────────────────────────────────────────────
export const analyticsApi = {
  overview: (days = 30) => api.get('/analytics/overview/', { params: { days } }),
  revenueTrend: (days = 30, group_by = 'day') => api.get('/analytics/revenue_trend/', { params: { days, group_by } }),
  topProducts: (days = 30, limit = 10) => api.get('/analytics/top_products/', { params: { days, limit } }),
  topCustomers: (days = 30, limit = 10) => api.get('/analytics/top_customers/', { params: { days, limit } }),
  salesByChannel: (days = 30) => api.get('/analytics/sales_by_channel/', { params: { days } }),
  warehouseComparison: () => api.get('/analytics/warehouse_comparison/'),
  stockMovementTrend: (days = 30) => api.get('/analytics/stock_movement_trend/', { params: { days } }),
  inventoryAging: () => api.get('/analytics/inventory_aging/'),
}

// ── Notifications ─────────────────────────────────────────────────────────────
export const notificationsApi = {
  list: (params) => api.get('/notifications/', { params }),
  unread: () => api.get('/notifications/unread/'),
  count: () => api.get('/notifications/count/'),
  markRead: (id) => api.post(`/notifications/${id}/read/`),
  markAllRead: () => api.post('/notifications/read_all/'),
}
