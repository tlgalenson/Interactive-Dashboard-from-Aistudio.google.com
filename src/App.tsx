import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Download,
  LayoutDashboard,
  Menu,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import {
  DashboardView,
  DrilldownSelection,
  FilterState,
  SalesLineItem,
} from './types/sales';
import {
  computeKpis,
  computePaymentSummary,
  computeProductPerformance,
  DEFAULT_CSV_URL,
  exportItemsToCsv,
  filterSalesItems,
  groupOrders,
  parseSalesCsv,
  rebuildOrderMetadata,
} from './utils/salesAnalytics';
import { OverviewView } from './components/OverviewView';
import { ProductsView } from './components/ProductsView';
import { TrendsCalendarView } from './components/TrendsCalendarView';
import { PaymentsBasketsView } from './components/PaymentsBasketsView';
import { ChartExplorerView } from './components/ChartExplorerView';
import { TransactionsView } from './components/TransactionsView';
import { DrilldownDrawer } from './components/DrilldownDrawer';
import { UploadCsvModal } from './components/UploadCsvModal';

const NAV_ITEMS: Array<{
  id: DashboardView;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: BarChart3 },
  { id: 'trends', label: 'Trends & Calendar', icon: CalendarDays },
  { id: 'payments', label: 'Payments & Baskets', icon: CreditCard },
  { id: 'explorer', label: 'Chart Explorer', icon: SlidersHorizontal },
  { id: 'transactions', label: 'Transactions', icon: Table2 },
];

export default function App() {
  const [rawItems, setRawItems] = useState<SalesLineItem[]>([]);
  const [datasetLabel, setDatasetLabel] = useState('Sales_data_3059f851.csv');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<DashboardView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [drilldown, setDrilldown] = useState<DrilldownSelection>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>({
    startDate: '',
    endDate: '',
    paymentMethods: [],
    product: 'ALL',
    basketType: 'ALL',
  });

  // Sync Tailwind dark class on documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  const loadDefaultCsv = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(DEFAULT_CSV_URL);
      if (!response.ok) {
        throw new Error(`Could not load sales CSV (${response.status}).`);
      }
      const text = await response.text();
      const parsed = parseSalesCsv(text);
      const dates = parsed.map((p) => p.date).sort();
      setRawItems(parsed);
      setDatasetLabel('Sales_data_3059f851.csv');
      setUploadNotice(null);
      setFilters({
        startDate: dates[0] ?? '',
        endDate: dates[dates.length - 1] ?? '',
        paymentMethods: [],
        product: 'ALL',
        basketType: 'ALL',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse sales data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDefaultCsv();
  }, []);

  const dataBounds = useMemo(() => {
    if (rawItems.length === 0) {
      return {
        minDate: '',
        maxDate: '',
        allProducts: [] as string[],
        allPayments: [] as string[],
        allMonths: [] as Array<{ key: string; label: string; start: string; end: string }>,
      };
    }

    const dates = rawItems.map((r) => r.date).sort();
    const productSet = Array.from(new Set(rawItems.map((r) => r.product))).sort();
    const paymentSet = Array.from(new Set(rawItems.map((r) => r.paymentMethod))).sort();

    const monthMap = new Map<string, { label: string; start: string; end: string }>();
    for (const item of rawItems) {
      const existing = monthMap.get(item.monthKey);
      if (!existing) {
        monthMap.set(item.monthKey, {
          label: item.monthLabel,
          start: item.date,
          end: item.date,
        });
      } else {
        if (item.date < existing.start) existing.start = item.date;
        if (item.date > existing.end) existing.end = item.date;
      }
    }

    const allMonths = Array.from(monthMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, val]) => ({ key, ...val }));

    return {
      minDate: dates[0],
      maxDate: dates[dates.length - 1],
      allProducts: productSet,
      allPayments: paymentSet,
      allMonths,
    };
  }, [rawItems]);

  const filteredItems = useMemo(
    () => filterSalesItems(rawItems, filters),
    [rawItems, filters]
  );

  const filteredOrders = useMemo(() => groupOrders(filteredItems), [filteredItems]);
  const kpis = useMemo(() => computeKpis(filteredItems), [filteredItems]);
  const products = useMemo(() => computeProductPerformance(filteredItems), [filteredItems]);
  const payments = useMemo(() => computePaymentSummary(filteredItems), [filteredItems]);

  const hasActiveFilters = useMemo(() => {
    return (
      filters.startDate !== dataBounds.minDate ||
      filters.endDate !== dataBounds.maxDate ||
      filters.paymentMethods.length > 0 ||
      filters.product !== 'ALL' ||
      filters.basketType !== 'ALL'
    );
  }, [filters, dataBounds]);

  const resetFilters = () => {
    setFilters({
      startDate: dataBounds.minDate,
      endDate: dataBounds.maxDate,
      paymentMethods: [],
      product: 'ALL',
      basketType: 'ALL',
    });
  };

  const togglePaymentFilter = (method: string) => {
    setFilters((prev) => {
      const exists = prev.paymentMethods.includes(method);
      const next = exists
        ? prev.paymentMethods.filter((m) => m !== method)
        : [...prev.paymentMethods, method];
      return { ...prev, paymentMethods: next };
    });
  };

  const handleApplyDrilldownFilter = (selection: NonNullable<DrilldownSelection>) => {
    if (selection.type === 'product') {
      setFilters((prev) => ({ ...prev, product: selection.product }));
    } else if (selection.type === 'date') {
      setFilters((prev) => ({ ...prev, startDate: selection.date, endDate: selection.date }));
    } else if (selection.type === 'payment') {
      setFilters((prev) => ({ ...prev, paymentMethods: [selection.method] }));
    }
  };

  const handleExportCsv = () => {
    const csv = exportItemsToCsv(filteredItems);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = hasActiveFilters ? 'filtered_sales_data.csv' : datasetLabel;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportComplete = ({
    items,
    fileName,
    mode,
  }: {
    items: SalesLineItem[];
    fileName: string;
    mode: 'replace' | 'append';
  }) => {
    const nextItems = mode === 'append' ? rebuildOrderMetadata([...rawItems, ...items]) : items;
    const dates = nextItems.map((p) => p.date).sort();
    setRawItems(nextItems);
    setDatasetLabel(mode === 'append' ? `${datasetLabel} + ${fileName}` : fileName);
    setError(null);
    setDrilldown(null);
    setFilters({
      startDate: dates[0] ?? '',
      endDate: dates[dates.length - 1] ?? '',
      paymentMethods: [],
      product: 'ALL',
      basketType: 'ALL',
    });
    setUploadNotice(
      mode === 'append'
        ? `Appended ${items.length} rows from ${fileName} (${nextItems.length} total rows)`
        : `Loaded ${fileName} · ${items.length} rows`
    );
  };

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];

  const activeMonthKey = useMemo(() => {
    if (filters.startDate === dataBounds.minDate && filters.endDate === dataBounds.maxDate) {
      return 'ALL';
    }
    const found = dataBounds.allMonths.find(
      (m) => m.start === filters.startDate && m.end === filters.endDate
    );
    return found ? found.key : 'CUSTOM';
  }, [filters.startDate, filters.endDate, dataBounds]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation (248px fixed on desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[248px] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('overview');
              setMobileMenuOpen(false);
            }}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Threadline
          </a>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Dashboard views" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Dataset Source Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="space-y-0.5">
            <div className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
              {datasetLabel}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {rawItems.length} rows · {dataBounds.allProducts.length} SKUs
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setUploadModalOpen(true);
              }}
              className="flex-1 py-1.5 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload CSV
            </button>
            {datasetLabel !== 'Sales_data_3059f851.csv' && (
              <button
                type="button"
                onClick={loadDefaultCsv}
                title="Restore provided dataset"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, clean action buttons on right */}
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline whitespace-nowrap">
                Sales Analytics
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-50 truncate">
                {activeNavMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload CSV
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredItems.length === 0}
              className="h-9 px-3.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </header>

        {/* Global Interactive Cross-Filter Toolbar */}
        {!loading && !error && (
          <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex flex-wrap items-center gap-3">
              {/* Period Quick Presets */}
              <div
                role="group"
                aria-label="Period presets"
                className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
              >
                <button
                  type="button"
                  onClick={() =>
                    setFilters((f) => ({
                      ...f,
                      startDate: dataBounds.minDate,
                      endDate: dataBounds.maxDate,
                    }))
                  }
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    activeMonthKey === 'ALL'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  All Dates
                </button>
                {dataBounds.allMonths.map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() =>
                      setFilters((f) => ({
                        ...f,
                        startDate: m.start,
                        endDate: m.end,
                      }))
                    }
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      activeMonthKey === m.key
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {m.label.split(' ')[0]}
                  </button>
                ))}
              </div>

              {/* Date Range Pickers */}
              <div className="flex items-center gap-1.5 text-xs">
                <input
                  type="date"
                  aria-label="Start date"
                  value={filters.startDate}
                  min={dataBounds.minDate}
                  max={filters.endDate || dataBounds.maxDate}
                  onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
                  className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <span className="text-slate-400">–</span>
                <input
                  type="date"
                  aria-label="End date"
                  value={filters.endDate}
                  min={filters.startDate || dataBounds.minDate}
                  max={dataBounds.maxDate}
                  onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
                  className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {/* Product Filter */}
              <select
                aria-label="Filter by product"
                value={filters.product}
                onChange={(e) => setFilters((f) => ({ ...f, product: e.target.value }))}
                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-200 max-w-[200px] focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="ALL">All Products ({dataBounds.allProducts.length})</option>
                {dataBounds.allProducts.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>

              {/* Basket Filter */}
              <select
                aria-label="Filter by order size"
                value={filters.basketType}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    basketType: e.target.value as FilterState['basketType'],
                  }))
                }
                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="ALL">All Baskets</option>
                <option value="SINGLE">Single-Item Orders</option>
                <option value="MULTI">Multi-Item Orders</option>
              </select>

              {/* Payment Method Multi-Toggle */}
              <div
                role="group"
                aria-label="Filter by payment method"
                className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800/80 rounded-lg flex-wrap"
              >
                {dataBounds.allPayments.map((method) => {
                  const selected = filters.paymentMethods.includes(method);
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => togglePaymentFilter(method)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {method}
                    </button>
                  );
                })}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="ml-auto h-8 px-2.5 rounded-lg text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Filters
                </button>
              )}
            </div>
          </div>
        )}

        {/* Active Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {uploadNotice && (
            <div className="mb-5 px-4 py-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/70 flex items-center justify-between gap-3 text-xs text-emerald-800 dark:text-emerald-200">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span className="truncate font-medium">{uploadNotice}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={loadDefaultCsv}
                  className="font-medium underline hover:opacity-80 cursor-pointer whitespace-nowrap"
                >
                  Restore original CSV
                </button>
                <button
                  type="button"
                  onClick={() => setUploadNotice(null)}
                  aria-label="Dismiss notification"
                  className="p-0.5 hover:opacity-80 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
          {loading ? (
            <div className="space-y-6" aria-busy="true">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse"
                  />
                ))}
              </div>
              <div className="h-[360px] rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
            </div>
          ) : error ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center max-w-lg mx-auto my-12 space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Could not load dataset
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">{error}</p>
              <button
                type="button"
                onClick={loadDefaultCsv}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
              >
                Retry Loading CSV
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center max-w-lg mx-auto my-12 space-y-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                No transactions match the current filters
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Adjust the date range, product, basket size, or payment method filters to restore results.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              {activeView === 'overview' && (
                <OverviewView
                  items={filteredItems}
                  kpis={kpis}
                  products={products}
                  payments={payments}
                  rangeStart={filters.startDate || dataBounds.minDate}
                  rangeEnd={filters.endDate || dataBounds.maxDate}
                  isDark={isDark}
                  onDrilldown={setDrilldown}
                  onNavigateView={(view) => setActiveView(view)}
                />
              )}
              {activeView === 'products' && (
                <ProductsView
                  products={products}
                  isDark={isDark}
                  onDrilldown={setDrilldown}
                />
              )}
              {activeView === 'trends' && (
                <TrendsCalendarView
                  items={filteredItems}
                  rangeStart={filters.startDate || dataBounds.minDate}
                  rangeEnd={filters.endDate || dataBounds.maxDate}
                  isDark={isDark}
                  onDrilldown={setDrilldown}
                />
              )}
              {activeView === 'payments' && (
                <PaymentsBasketsView
                  items={filteredItems}
                  orders={filteredOrders}
                  payments={payments}
                  rangeStart={filters.startDate || dataBounds.minDate}
                  rangeEnd={filters.endDate || dataBounds.maxDate}
                  isDark={isDark}
                  onDrilldown={setDrilldown}
                />
              )}
              {activeView === 'explorer' && (
                <ChartExplorerView items={filteredItems} isDark={isDark} />
              )}
              {activeView === 'transactions' && (
                <TransactionsView
                  items={filteredItems}
                  orders={filteredOrders}
                  onDrilldown={setDrilldown}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Contextual Slide-Over Drilldown Inspector */}
      <DrilldownDrawer
        selection={drilldown}
        allItems={rawItems}
        onClose={() => setDrilldown(null)}
        onApplyFilter={handleApplyDrilldownFilter}
      />

      {/* Interactive CSV Upload & Column Mapping Modal */}
      <UploadCsvModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onImportComplete={handleImportComplete}
      />
    </div>
  );
}
