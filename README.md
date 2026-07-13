# InventoPro React Frontend

A full production-ready single-page application built with **Vite + React 18 + Tailwind CSS + Recharts + Zustand**.

---

## Tech stack

| Layer | Library |
|---|---|
| Bundler | Vite 5 |
| UI framework | React 18 |
| Styling | Tailwind CSS 3 (custom design tokens) |
| State management | Zustand (persisted to localStorage) |
| HTTP client | Axios (auto-refresh on 401) |
| Charts | Recharts (AreaChart, BarChart, PieChart) |
| Icons | Lucide React |
| Routing | React Router v6 |
| Toasts | React Hot Toast |
| Date formatting | date-fns |

---

## Quick start

### 1. Install dependencies

```bash
cd inventopro-react
npm install
```

### 2. Start the dev server

```bash
npm run dev
```

Opens at `http://localhost:5173`.

The Vite dev server proxies all `/api/*` calls to `http://127.0.0.1:8000`, so **no CORS configuration is needed in development**.

### 3. Make sure your Django backend is running

```bash
# In your backend directory
python manage.py runserver
```

### 4. Change the backend URL (optional)

Edit `vite.config.js`:

```js
proxy: {
  '/api': {
    target: 'http://127.0.0.1:8000',  // ← change this
    changeOrigin: true,
  }
}
```

---

## Project structure

```
src/
├── api/
│   ├── client.js          Axios instance — auto auth headers + 401 refresh
│   └── services.js        All API modules: authApi, tenantApi, productsApi…
│
├── store/
│   └── authStore.js       Zustand store persisted to localStorage
│                          Holds accessToken, refreshToken, user, tenant,
│                          permissions[], role
│
├── utils/
│   └── index.js           fmt(), fmtDate(), fmtNumber(), initials(),
│                          titleCase(), statusBadgeClass(), currencySymbol()
│
├── hooks/
│   └── index.js           useApi(), useDebounce(), usePagination()
│
├── components/
│   ├── ui/index.jsx       All shared components:
│   │                        StatusBadge, Spinner, LoadingScreen, EmptyState,
│   │                        Modal, ConfirmModal, Pagination, SearchInput,
│   │                        StatCard, FormField, PageHeader, TableWrapper, Select
│   └── layout/
│       └── AppLayout.jsx  App shell: permission-filtered sidebar,
│                          topbar with notification bell + logout
│
└── pages/
    ├── auth/           LoginPage, RegisterPage
    ├── dashboard/      DashboardPage (KPIs, AreaChart, PieChart, top tables)
    ├── products/       ProductsPage (CRUD), CategoriesPage
    ├── inventory/      StockPage, MovementsPage, TransfersPage,
    │                   BatchesPage, WarehousesPage
    ├── sales/          POSPage (full cart+session), OrdersPage, CustomersPage
    ├── purchases/      PurchaseOrdersPage, SuppliersPage
    ├── finance/        ExpensesPage, ProfitLossPage (BarChart + text breakdown)
    ├── analytics/      AnalyticsPage (AreaChart, BarChart, PieChart, tables)
    ├── team/           TeamPage (invite/role/remove), RolesPage (permission checklist)
    └── settings/       SettingsPage (tabbed: Business / Operations / My account)
```

---

## How auth works

1. On login, the backend returns `{ access, refresh, user, tenant }`.
2. The JWT payload embeds `permissions[]` and `role` — decoded client-side, never re-fetched.
3. Zustand persists everything to `localStorage` under key `inventopro-auth`.
4. The Axios interceptor injects `Authorization: Bearer <token>` and `X-Tenant-Slug: <slug>` on every request.
5. On a `401`, the client calls `/auth/token/refresh/` once automatically, retries the original request, then redirects to `/login` if refresh also fails.

---

## How permissions work

The sidebar filters navigation links based on the JWT-embedded permission list:

```js
{ to: '/team', label: 'Team', perm: 'users.manage' }
```

Individual pages gate buttons the same way:

```js
const canManage = permissions.includes('products.create')
```

The permission set updates automatically on next login whenever a tenant owner edits roles.

---

## Build for production

```bash
npm run build
```

Output goes to `dist/`. Serve it with any static host (nginx, Vercel, Netlify, S3 + CloudFront). Remember to configure your server to always serve `index.html` for any path (SPA fallback).

**Nginx snippet:**
```nginx
location / {
  root /var/www/inventopro;
  try_files $uri $uri/ /index.html;
}
```

For production, point axios at your real API by setting the `target` in `vite.config.js` (dev) or updating `BASE_URL` in `src/api/client.js` (prod build).

---

## Environment variable approach (optional)

To avoid hardcoding the API URL, add a `.env` file:

```
VITE_API_BASE_URL=https://api.yourapp.com/api/v1
```

Then in `src/api/client.js`:

```js
export const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'
```

---

## Known design decisions

- **No TypeScript** — kept plain JS to match the existing backend integration pattern and reduce setup friction.
- **No code splitting** — all routes are statically imported. The bundle is ~230 kB gzipped which is fine for an internal tool. Add `React.lazy()` + `Suspense` per route if load time ever becomes a concern.
- **Product picker is UUID-paste** — stock adjust, transfers, and PO create forms take a raw product UUID. Wire up a `SearchInput` with a live `productsApi.list({ search })` call to make it fully user-friendly.
