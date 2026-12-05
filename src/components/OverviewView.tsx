import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight } from 'lucide-react';
import {
  DrilldownSelection,
  KpiSummary,
  PaymentSummary,
  ProductPerformance,
  SalesLineItem,
} from '../types/sales';
import {
  buildTimeSeries,
  formatCurrency,
  formatCurrencyExact,
  formatPercent,
  formatShortDate,
} from '../utils/salesAnalytics';

interface OverviewViewProps {
  items: SalesLineItem[];
  kpis: KpiSummary;
  products: ProductPerformance[];
  payments: PaymentSummary[];
  rangeStart: string;
  rangeEnd: string;
  isDark: boolean;
  onDrilldown: (selection: DrilldownSelection) => void;
  onNavigateView: (view: 'products' | 'trends' | 'payments' | 'transactions') => void;
}

type SeriesChartMode = 'area' | 'line' | 'bar' | 'cumulative';
type SeriesGranularity = 'daily' | 'weekly' | 'monthly';
type SeriesMetric = 'revenue' | 'units' | 'orders';

export const OverviewView: React.FC<OverviewViewProps> = ({
  items,
  kpis,
  products,
  payments,
  rangeStart,
  rangeEnd,
  isDark,
  onDrilldown,
  onNavigateView,
}) => {
  const [chartMode, setChartMode] = useState<SeriesChartMode>('area');
  const [granularity, setGranularity] = useState<SeriesGranularity>('daily');
  const [metric, setMetric] = useState<SeriesMetric>('revenue');
  const [paymentChartType, setPaymentChartType] = useState<'donut' | 'bar'>('donut');

  const timeSeries = useMemo(
    () => buildTimeSeries(items, granularity, rangeStart, rangeEnd),
    [items, granularity, rangeStart, rangeEnd]
  );

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';

  const activeDataKey =
    chartMode === 'cumulative'
      ? 'cumulativeRevenue'
      : metric === 'revenue'
        ? 'revenue'
        : metric === 'units'
          ? 'units'
          : 'orders';

  const formatMetricValue = (val: number) => {
    if (chartMode === 'cumulative' || metric === 'revenue') {
      return formatCurrencyExact(val);
    }
    return `${val.toLocaleString()} ${metric === 'units' ? 'units' : 'orders'}`;
  };

  const formatAxisTick = (val: number) => {
    if (chartMode === 'cumulative' || metric === 'revenue') {
      return val >= 1000 ? `$${(val / 1000).toFixed(1)}k` : `$${val}`;
    }
    return String(val);
  };

  const topProducts = products.slice(0, 6);
  const maxProductRev = topProducts[0]?.revenue ?? 1;

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip - Flat single-elevation container with hairline column dividers */}
      <section
        aria-label="Key Performance Metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800"
      >
        <div className="p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Revenue
          </span>
          <div className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 font-mono tabular-nums">
            {formatCurrencyExact(kpis.totalRevenue)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
            <span className="font-mono tabular-nums">
              {formatCurrency(kpis.avgDailyRevenue)}/active day
            </span>
            <span aria-hidden="true">·</span>
            <span>{kpis.activeDays} active days</span>
          </div>
        </div>

        <div className="p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Unique Orders & Units
          </span>
          <div className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 font-mono tabular-nums">
            {kpis.uniqueOrders.toLocaleString()}
            <span className="text-base font-normal text-slate-400 dark:text-slate-500 ml-2">
              / {kpis.unitsSold.toLocaleString()} items
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
            <span className="font-mono tabular-nums">
              {(kpis.uniqueOrders > 0 ? kpis.unitsSold / kpis.uniqueOrders : 0).toFixed(2)} items/order
            </span>
            <span aria-hidden="true">·</span>
            <span>{kpis.multiItemOrders} multi-item</span>
          </div>
        </div>

        <div className="p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Average Order Value
          </span>
          <div className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 font-mono tabular-nums">
            {formatCurrencyExact(kpis.avgOrderValue)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
            <span>Avg unit price</span>
            <span className="font-mono tabular-nums">{formatCurrencyExact(kpis.avgItemPrice)}</span>
          </div>
        </div>

        <div className="p-5 flex flex-col justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Peak Sales Day
          </span>
          {kpis.peakDay ? (
            <>
              <button
                type="button"
                onClick={() => onDrilldown({ type: 'date', date: kpis.peakDay!.date })}
                className="text-left group inline-flex items-baseline gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
              >
                <span className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 font-mono tabular-nums group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {formatCurrency(kpis.peakDay.revenue)}
                </span>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors shrink-0" />
              </button>
              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span>{formatShortDate(kpis.peakDay.date)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{kpis.peakDay.units} items sold</span>
              </div>
            </>
          ) : (
            <div className="text-sm text-slate-400">No data in range</div>
          )}
        </div>
      </section>

      {/* Primary Time-Series Visualization Panel (Dominant Focal Anchor) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Sales Trajectory Over Time
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Switch between chart representations, time groupings, and metrics. Click any daily point to inspect orders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Chart Mode Switcher */}
            <div
              role="group"
              aria-label="Chart type"
              className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
            >
              {(
                [
                  { id: 'area', label: 'Area' },
                  { id: 'line', label: 'Line' },
                  { id: 'bar', label: 'Bar' },
                  { id: 'cumulative', label: 'Cumulative' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setChartMode(opt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartMode === opt.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Granularity Switcher */}
            <div
              role="group"
              aria-label="Time granularity"
              className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
            >
              {(
                [
                  { id: 'daily', label: 'Daily' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'monthly', label: 'Monthly' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGranularity(opt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    granularity === opt.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Metric Selector (disabled when Cumulative is active) */}
            {chartMode !== 'cumulative' && (
              <div
                role="group"
                aria-label="Metric"
                className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
              >
                {(
                  [
                    { id: 'revenue', label: 'Revenue' },
                    { id: 'units', label: 'Units' },
                    { id: 'orders', label: 'Orders' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMetric(opt.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      metric === opt.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="h-[320px] w-full pt-5">
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'bar' ? (
              <BarChart
                data={timeSeries}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                onClick={(state) => {
                  const idx = Number(state?.activeTooltipIndex);
                  const pt = Number.isInteger(idx) ? timeSeries[idx] : undefined;
                  if (granularity === 'daily' && pt?.key) {
                    onDrilldown({ type: 'date', date: pt.key });
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis
                  tickFormatter={formatAxisTick}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const point = payload[0].payload;
                    return (
                      <div
                        style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                        className="border rounded-lg px-3.5 py-2.5 shadow-sm text-xs space-y-1"
                      >
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {point.fullLabel}
                        </div>
                        <div className="font-mono tabular-nums text-blue-600 dark:text-blue-400 font-semibold">
                          {formatMetricValue(point[activeDataKey])}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {point.orders} orders · {point.units} items
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey={activeDataKey}
                  fill="#2563EB"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={44}
                  className="cursor-pointer"
                />
              </BarChart>
            ) : chartMode === 'line' ? (
              <LineChart
                data={timeSeries}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                onClick={(state) => {
                  const idx = Number(state?.activeTooltipIndex);
                  const pt = Number.isInteger(idx) ? timeSeries[idx] : undefined;
                  if (granularity === 'daily' && pt?.key) {
                    onDrilldown({ type: 'date', date: pt.key });
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis
                  tickFormatter={formatAxisTick}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const point = payload[0].payload;
                    return (
                      <div
                        style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                        className="border rounded-lg px-3.5 py-2.5 shadow-sm text-xs space-y-1"
                      >
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {point.fullLabel}
                        </div>
                        <div className="font-mono tabular-nums text-blue-600 dark:text-blue-400 font-semibold">
                          {formatMetricValue(point[activeDataKey])}
                        </div>
                        {metric === 'revenue' && granularity === 'daily' && (
                          <div className="font-mono tabular-nums text-teal-600 dark:text-teal-400">
                            7-day avg: {formatCurrencyExact(point.movingAvg7d)}
                          </div>
                        )}
                        <div className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {point.orders} orders · {point.units} items
                        </div>
                      </div>
                    );
                  }}
                />
                <Line
                  type="monotone"
                  dataKey={activeDataKey}
                  stroke="#2563EB"
                  strokeWidth={2}
                  dot={{ r: granularity === 'daily' ? 2.5 : 4, fill: '#2563EB', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#1D4ED8', className: 'cursor-pointer' }}
                />
                {metric === 'revenue' && granularity === 'daily' && (
                  <Line
                    type="monotone"
                    dataKey="movingAvg7d"
                    stroke="#0D9488"
                    strokeWidth={1.75}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                )}
              </LineChart>
            ) : (
              <AreaChart
                data={timeSeries}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                onClick={(state) => {
                  const idx = Number(state?.activeTooltipIndex);
                  const pt = Number.isInteger(idx) ? timeSeries[idx] : undefined;
                  if (granularity === 'daily' && pt?.key) {
                    onDrilldown({ type: 'date', date: pt.key });
                  }
                }}
              >
                <defs>
                  <linearGradient id="primarySalesArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                  minTickGap={22}
                />
                <YAxis
                  tickFormatter={formatAxisTick}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const point = payload[0].payload;
                    return (
                      <div
                        style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                        className="border rounded-lg px-3.5 py-2.5 shadow-sm text-xs space-y-1"
                      >
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {point.fullLabel}
                        </div>
                        <div className="font-mono tabular-nums text-blue-600 dark:text-blue-400 font-semibold">
                          {formatMetricValue(point[activeDataKey])}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {point.orders} orders · {point.units} items
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={activeDataKey}
                  stroke="#2563EB"
                  strokeWidth={2}
                  fill="url(#primarySalesArea)"
                  activeDot={{ r: 5, fill: '#1D4ED8', className: 'cursor-pointer' }}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Secondary Split: Top Products Leaderboard + Payment Method Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Top Products */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Top Products by Revenue
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Showing top {topProducts.length} of {products.length} active SKUs
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateView('products')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all products
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2 flex-1">
            {topProducts.map((p, index) => (
              <button
                key={p.product}
                type="button"
                onClick={() => onDrilldown({ type: 'product', product: p.product })}
                className="w-full py-3 flex flex-col gap-1.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-xs font-mono tabular-nums text-slate-400 w-4 shrink-0">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {p.product}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {p.unitsSold} units
                    </span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-50 w-20 text-right">
                      {formatCurrency(p.revenue)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 pl-6">
                  <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(4, (p.revenue / maxProductRev) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 w-10 text-right">
                    {formatPercent(p.revenueShare)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Payment Method Mix */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Payment Method Share
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Revenue split across {payments.length} tender types
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800/80 rounded-md">
              <button
                type="button"
                onClick={() => setPaymentChartType('donut')}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  paymentChartType === 'donut'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Donut
              </button>
              <button
                type="button"
                onClick={() => setPaymentChartType('bar')}
                className={`px-2 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                  paymentChartType === 'bar'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Bars
              </button>
            </div>
          </div>

          <div className="h-[200px] w-full my-3">
            <ResponsiveContainer width="100%" height="100%">
              {paymentChartType === 'donut' ? (
                <PieChart>
                  <Pie
                    data={payments}
                    dataKey="revenue"
                    nameKey="method"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={84}
                    paddingAngle={2}
                    stroke="none"
                    onClick={(entry) => {
                      const method = (entry?.payload as PaymentSummary | undefined)?.method ?? (entry as { method?: string })?.method;
                      if (method) onDrilldown({ type: 'payment', method });
                    }}
                    className="cursor-pointer"
                  >
                    {payments.map((entry) => (
                      <Cell key={entry.method} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const p = payload[0].payload as PaymentSummary;
                      return (
                        <div
                          style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                          className="border rounded-lg px-3 py-2 shadow-sm text-xs space-y-0.5"
                        >
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {p.method}
                          </div>
                          <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-50">
                            {formatCurrencyExact(p.revenue)} ({formatPercent(p.revenueShare)})
                          </div>
                          <div className="text-slate-500 font-mono tabular-nums">
                            {p.units} items · {p.uniqueOrders} orders
                          </div>
                        </div>
                      );
                    }}
                  />
                </PieChart>
              ) : (
                <BarChart
                  data={payments}
                  layout="vertical"
                  margin={{ top: 8, right: 16, left: 4, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    tickFormatter={(v) => `$${v}`}
                    tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="method"
                    width={82}
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const p = payload[0].payload as PaymentSummary;
                      return (
                        <div
                          style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                          className="border rounded-lg px-3 py-2 shadow-sm text-xs space-y-0.5"
                        >
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {p.method}
                          </div>
                          <div className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-50">
                            {formatCurrencyExact(p.revenue)} ({formatPercent(p.revenueShare)})
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="revenue"
                    radius={[0, 4, 4, 0]}
                    barSize={24}
                    onClick={(entry) => {
                      const method = (entry?.payload as PaymentSummary | undefined)?.method;
                      if (method) onDrilldown({ type: 'payment', method });
                    }}
                    className="cursor-pointer"
                  >
                    {payments.map((entry) => (
                      <Cell key={entry.method} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800 pt-2 mt-auto">
            {payments.map((pm) => (
              <button
                key={pm.method}
                type="button"
                onClick={() => onDrilldown({ type: 'payment', method: pm.method })}
                className="w-full py-2 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: pm.color }}
                    aria-hidden="true"
                  />
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                    {pm.method}
                  </span>
                  <span className="text-slate-400 font-mono tabular-nums">
                    {pm.units} items
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrency(pm.revenue)}
                  </span>
                  <span className="text-slate-500 w-11 text-right">
                    {formatPercent(pm.revenueShare)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
