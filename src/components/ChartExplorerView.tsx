import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SalesLineItem } from '../types/sales';
import {
  CHART_PALETTE,
  formatCurrencyExact,
  formatShortDate,
  getPaymentColor,
  roundMoney,
} from '../utils/salesAnalytics';

interface ChartExplorerViewProps {
  items: SalesLineItem[];
  isDark: boolean;
}

type ExplorerChartType = 'bar' | 'hbar' | 'line' | 'area' | 'pie' | 'radar';
type ExplorerDimension =
  | 'product'
  | 'dayOfWeek'
  | 'week'
  | 'month'
  | 'paymentMethod'
  | 'basketType'
  | 'date';
type ExplorerMeasure = 'revenue' | 'units' | 'orders' | 'avgPrice';
type ExplorerSplit = 'none' | 'paymentMethod' | 'month';
type ExplorerSort = 'natural' | 'desc' | 'asc';

const DAY_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface QuickPreset {
  label: string;
  chartType: ExplorerChartType;
  dimension: ExplorerDimension;
  measure: ExplorerMeasure;
  split: ExplorerSplit;
  sort: ExplorerSort;
}

const PRESETS: QuickPreset[] = [
  {
    label: 'Product Revenue by Tender',
    chartType: 'hbar',
    dimension: 'product',
    measure: 'revenue',
    split: 'paymentMethod',
    sort: 'desc',
  },
  {
    label: 'Weekly Units by Payment',
    chartType: 'bar',
    dimension: 'week',
    measure: 'units',
    split: 'paymentMethod',
    sort: 'natural',
  },
  {
    label: 'Day-of-Week Radar',
    chartType: 'radar',
    dimension: 'dayOfWeek',
    measure: 'revenue',
    split: 'none',
    sort: 'natural',
  },
  {
    label: 'Monthly Avg Price',
    chartType: 'line',
    dimension: 'month',
    measure: 'avgPrice',
    split: 'paymentMethod',
    sort: 'natural',
  },
  {
    label: 'Basket Share Donut',
    chartType: 'pie',
    dimension: 'basketType',
    measure: 'revenue',
    split: 'none',
    sort: 'desc',
  },
];

export const ChartExplorerView: React.FC<ChartExplorerViewProps> = ({ items, isDark }) => {
  const [chartType, setChartType] = useState<ExplorerChartType>('hbar');
  const [dimension, setDimension] = useState<ExplorerDimension>('product');
  const [measure, setMeasure] = useState<ExplorerMeasure>('revenue');
  const [split, setSplit] = useState<ExplorerSplit>('paymentMethod');
  const [sort, setSort] = useState<ExplorerSort>('desc');

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';

  const effectiveSplit: ExplorerSplit = chartType === 'pie' ? 'none' : split;

  const { rows, seriesKeys } = useMemo(() => {
    const getDimKeyAndLabel = (item: SalesLineItem): { key: string; label: string; sortKey: string } => {
      switch (dimension) {
        case 'product':
          return { key: item.product, label: item.shortProduct, sortKey: item.product };
        case 'dayOfWeek':
          return {
            key: item.dayOfWeekLabel,
            label: item.dayOfWeekLabel,
            sortKey: String(item.dayOfWeekIndex),
          };
        case 'week':
          return { key: item.weekStart, label: `Wk ${item.weekLabel}`, sortKey: item.weekStart };
        case 'month':
          return { key: item.monthKey, label: item.monthLabel, sortKey: item.monthKey };
        case 'paymentMethod':
          return { key: item.paymentMethod, label: item.paymentMethod, sortKey: item.paymentMethod };
        case 'basketType':
          return item.isMultiItemOrder
            ? { key: 'Multi-Item', label: 'Multi-Item Orders', sortKey: '2' }
            : { key: 'Single-Item', label: 'Single-Item Orders', sortKey: '1' };
        case 'date':
          return { key: item.date, label: formatShortDate(item.date), sortKey: item.date };
      }
    };

    const getSplitKey = (item: SalesLineItem): string | null => {
      if (effectiveSplit === 'paymentMethod') return item.paymentMethod;
      if (effectiveSplit === 'month') return item.monthLabel;
      return null;
    };

    interface BucketAccum {
      key: string;
      label: string;
      sortKey: string;
      revenue: number;
      units: number;
      orders: Set<string>;
      splits: Map<string, { revenue: number; units: number; orders: Set<string> }>;
    }

    const buckets = new Map<string, BucketAccum>();
    const splitKeySet = new Set<string>();

    // Seed day of week order if dimension is dayOfWeek
    if (dimension === 'dayOfWeek') {
      DAY_ORDER.forEach((d, idx) => {
        buckets.set(d, {
          key: d,
          label: d,
          sortKey: String(idx),
          revenue: 0,
          units: 0,
          orders: new Set(),
          splits: new Map(),
        });
      });
    }

    for (const item of items) {
      const { key, label, sortKey } = getDimKeyAndLabel(item);
      let b = buckets.get(key);
      if (!b) {
        b = {
          key,
          label,
          sortKey,
          revenue: 0,
          units: 0,
          orders: new Set(),
          splits: new Map(),
        };
        buckets.set(key, b);
      }

      b.revenue = roundMoney(b.revenue + item.price);
      b.units += 1;
      b.orders.add(item.orderNumber);

      const sKey = getSplitKey(item);
      if (sKey) {
        splitKeySet.add(sKey);
        let sb = b.splits.get(sKey);
        if (!sb) {
          sb = { revenue: 0, units: 0, orders: new Set() };
          b.splits.set(sKey, sb);
        }
        sb.revenue = roundMoney(sb.revenue + item.price);
        sb.units += 1;
        sb.orders.add(item.orderNumber);
      }
    }

    const evalMeasure = (acc: { revenue: number; units: number; orders: Set<string> }) => {
      switch (measure) {
        case 'revenue':
          return acc.revenue;
        case 'units':
          return acc.units;
        case 'orders':
          return acc.orders.size;
        case 'avgPrice':
          return acc.units > 0 ? roundMoney(acc.revenue / acc.units) : 0;
      }
    };

    const sortedSplitKeys = Array.from(splitKeySet).sort();

    const resultRows = Array.from(buckets.values()).map((b) => {
      const totalValue = evalMeasure(b);
      const row: Record<string, string | number> = {
        key: b.key,
        label: b.label,
        sortKey: b.sortKey,
        value: totalValue,
        revenue: b.revenue,
        units: b.units,
        orders: b.orders.size,
        avgPrice: b.units > 0 ? roundMoney(b.revenue / b.units) : 0,
      };
      for (const sk of sortedSplitKeys) {
        const sb = b.splits.get(sk);
        row[sk] = sb ? evalMeasure(sb) : 0;
      }
      return row;
    });

    if (sort === 'desc') {
      resultRows.sort((a, b) => Number(b.value) - Number(a.value));
    } else if (sort === 'asc') {
      resultRows.sort((a, b) => Number(a.value) - Number(b.value));
    } else {
      resultRows.sort((a, b) => String(a.sortKey).localeCompare(String(b.sortKey)));
    }

    return {
      rows: resultRows,
      seriesKeys: effectiveSplit === 'none' ? ['value'] : sortedSplitKeys,
    };
  }, [items, dimension, measure, effectiveSplit, sort]);

  const measureLabel =
    measure === 'revenue'
      ? 'Revenue ($)'
      : measure === 'units'
        ? 'Units Sold'
        : measure === 'orders'
          ? 'Unique Orders'
          : 'Avg Unit Price ($)';

  const formatVal = (v: number) =>
    measure === 'revenue' || measure === 'avgPrice' ? formatCurrencyExact(v) : v.toLocaleString();

  const formatTick = (v: number) =>
    measure === 'revenue' || measure === 'avgPrice'
      ? v >= 1000
        ? `$${(v / 1000).toFixed(1)}k`
        : `$${v}`
      : String(v);

  const getSeriesColor = (key: string, idx: number) => {
    if (effectiveSplit === 'paymentMethod') return getPaymentColor(key);
    if (key === 'value') return '#2563EB';
    return CHART_PALETTE[idx % CHART_PALETTE.length];
  };

  const applyPreset = (p: QuickPreset) => {
    setChartType(p.chartType);
    setDimension(p.dimension);
    setMeasure(p.measure);
    setSplit(p.split);
    setSort(p.sort);
  };

  return (
    <div className="space-y-6">
      {/* Control Studio Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Custom Visualization Explorer
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Combine any dimension, measure, series split, and chart geometry to inspect the dataset from any angle.
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Configuration Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <label className="flex flex-col gap-1.5 text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400">Chart Type</span>
            <select
              value={chartType}
              onChange={(e) => setChartType(e.target.value as ExplorerChartType)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="bar">Vertical Bar</option>
              <option value="hbar">Horizontal Bar</option>
              <option value="line">Line Chart</option>
              <option value="area">Area Chart</option>
              <option value="pie">Donut / Pie</option>
              <option value="radar">Radar Polar</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400">Group By (Dimension)</span>
            <select
              value={dimension}
              onChange={(e) => setDimension(e.target.value as ExplorerDimension)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="product">Product (12 SKUs)</option>
              <option value="dayOfWeek">Day of Week</option>
              <option value="week">Week</option>
              <option value="month">Month</option>
              <option value="date">Calendar Date</option>
              <option value="paymentMethod">Payment Method</option>
              <option value="basketType">Basket Size (Single vs Multi)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400">Measure (Y-Axis)</span>
            <select
              value={measure}
              onChange={(e) => setMeasure(e.target.value as ExplorerMeasure)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="revenue">Total Revenue ($)</option>
              <option value="units">Units Sold</option>
              <option value="orders">Unique Orders</option>
              <option value="avgPrice">Avg Item Price ($)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400">Breakdown Series</span>
            <select
              value={effectiveSplit}
              disabled={chartType === 'pie'}
              onChange={(e) => setSplit(e.target.value as ExplorerSplit)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="none">None (Single Series)</option>
              <option value="paymentMethod">Split by Payment Method</option>
              <option value="month">Split by Month</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-400">Ordering</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as ExplorerSort)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="desc">Highest First</option>
              <option value="asc">Lowest First</option>
              <option value="natural">Chronological / Natural</option>
            </select>
          </label>
        </div>

        {/* Dynamic Visualization Canvas */}
        <div className="h-[420px] w-full pt-3 border-t border-slate-100 dark:border-slate-800">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'bar' ? (
              <BarChart data={rows} margin={{ top: 12, right: 16, left: 4, bottom: 32 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                  angle={rows.length > 8 ? -25 : 0}
                  textAnchor={rows.length > 8 ? 'end' : 'middle'}
                  interval={rows.length > 20 ? 2 : 0}
                />
                <YAxis
                  tickFormatter={formatTick}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                  formatter={(v, name) => [
                    formatVal(Number(v ?? 0)),
                    name === 'value' ? measureLabel : String(name ?? ''),
                  ]}
                />
                {seriesKeys.length > 1 && <Legend wrapperStyle={{ fontSize: '12px' }} />}
                {seriesKeys.map((sk, idx) => (
                  <Bar
                    key={sk}
                    dataKey={sk}
                    name={sk === 'value' ? measureLabel : sk}
                    stackId={effectiveSplit !== 'none' && measure !== 'avgPrice' ? 'stack' : undefined}
                    fill={getSeriesColor(sk, idx)}
                    radius={effectiveSplit === 'none' ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                    maxBarSize={44}
                  />
                ))}
              </BarChart>
            ) : chartType === 'hbar' ? (
              <BarChart
                data={rows}
                layout="vertical"
                margin={{ top: 8, right: 24, left: 16, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={formatTick}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={136}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                  formatter={(v, name) => [
                    formatVal(Number(v ?? 0)),
                    name === 'value' ? measureLabel : String(name ?? ''),
                  ]}
                />
                {seriesKeys.length > 1 && <Legend wrapperStyle={{ fontSize: '12px' }} />}
                {seriesKeys.map((sk, idx) => (
                  <Bar
                    key={sk}
                    dataKey={sk}
                    name={sk === 'value' ? measureLabel : sk}
                    stackId={effectiveSplit !== 'none' && measure !== 'avgPrice' ? 'stack' : undefined}
                    fill={getSeriesColor(sk, idx)}
                    radius={effectiveSplit === 'none' ? [0, 4, 4, 0] : [0, 0, 0, 0]}
                    barSize={rows.length > 14 ? 12 : 20}
                  />
                ))}
              </BarChart>
            ) : chartType === 'line' ? (
              <LineChart data={rows} margin={{ top: 12, right: 16, left: 4, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatTick}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                  formatter={(v, name) => [
                    formatVal(Number(v ?? 0)),
                    name === 'value' ? measureLabel : String(name ?? ''),
                  ]}
                />
                {seriesKeys.length > 1 && <Legend wrapperStyle={{ fontSize: '12px' }} />}
                {seriesKeys.map((sk, idx) => (
                  <Line
                    key={sk}
                    type="monotone"
                    dataKey={sk}
                    name={sk === 'value' ? measureLabel : sk}
                    stroke={getSeriesColor(sk, idx)}
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: getSeriesColor(sk, idx), strokeWidth: 0 }}
                  />
                ))}
              </LineChart>
            ) : chartType === 'area' ? (
              <AreaChart data={rows} margin={{ top: 12, right: 16, left: 4, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatTick}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                  formatter={(v, name) => [
                    formatVal(Number(v ?? 0)),
                    name === 'value' ? measureLabel : String(name ?? ''),
                  ]}
                />
                {seriesKeys.length > 1 && <Legend wrapperStyle={{ fontSize: '12px' }} />}
                {seriesKeys.map((sk, idx) => (
                  <Area
                    key={sk}
                    type="monotone"
                    dataKey={sk}
                    name={sk === 'value' ? measureLabel : sk}
                    stackId={effectiveSplit !== 'none' && measure !== 'avgPrice' ? 'stack' : undefined}
                    stroke={getSeriesColor(sk, idx)}
                    fill={getSeriesColor(sk, idx)}
                    fillOpacity={0.28}
                  />
                ))}
              </AreaChart>
            ) : chartType === 'pie' ? (
              <PieChart>
                <Pie
                  data={rows}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={76}
                  outerRadius={140}
                  paddingAngle={2}
                  stroke="none"
                >
                  {rows.map((entry, idx) => (
                    <Cell
                      key={String(entry.key)}
                      fill={
                        dimension === 'paymentMethod'
                          ? getPaymentColor(String(entry.key))
                          : CHART_PALETTE[idx % CHART_PALETTE.length]
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [formatVal(Number(v ?? 0)), measureLabel]}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            ) : (
              <RadarChart cx="50%" cy="50%" outerRadius="74%" data={rows}>
                <PolarGrid stroke={gridStroke} />
                <PolarAngleAxis dataKey="label" tick={{ fill: tickColor, fontSize: 11 }} />
                <PolarRadiusAxis
                  tickFormatter={formatTick}
                  tick={{ fill: tickColor, fontSize: 10, fontFamily: 'JetBrains Mono' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                  formatter={(v, name) => [
                    formatVal(Number(v ?? 0)),
                    name === 'value' ? measureLabel : String(name ?? ''),
                  ]}
                />
                {seriesKeys.length > 1 && <Legend wrapperStyle={{ fontSize: '12px' }} />}
                {seriesKeys.map((sk, idx) => (
                  <Radar
                    key={sk}
                    name={sk === 'value' ? measureLabel : sk}
                    dataKey={sk}
                    stroke={getSeriesColor(sk, idx)}
                    fill={getSeriesColor(sk, idx)}
                    fillOpacity={0.24}
                  />
                ))}
              </RadarChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Backing Summary Table for the Current Custom Slice */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            Underlying Slice Table
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {rows.length} groups
          </span>
        </div>
        <div className="overflow-x-auto max-h-[300px]">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-2.5 px-6">Group</th>
                <th className="py-2.5 px-4 text-right">Revenue</th>
                <th className="py-2.5 px-4 text-right">Units</th>
                <th className="py-2.5 px-4 text-right">Orders</th>
                <th className="py-2.5 px-6 text-right">Avg Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {rows.map((r) => (
                <tr key={String(r.key)} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-6 font-medium text-slate-900 dark:text-slate-100">
                    {String(r.key)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-50">
                    {formatCurrencyExact(Number(r.revenue))}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {Number(r.units)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {Number(r.orders)}
                  </td>
                  <td className="py-2.5 px-6 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {formatCurrencyExact(Number(r.avgPrice))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
