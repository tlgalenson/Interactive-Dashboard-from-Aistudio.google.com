import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { ArrowUpDown } from 'lucide-react';
import { DrilldownSelection, ProductPerformance } from '../types/sales';
import {
  CHART_PALETTE,
  formatCurrency,
  formatCurrencyExact,
  formatPercent,
} from '../utils/salesAnalytics';

interface ProductsViewProps {
  products: ProductPerformance[];
  isDark: boolean;
  onDrilldown: (selection: DrilldownSelection) => void;
}

type ProductChartType = 'bar' | 'scatter' | 'treemap';
type BarMeasure = 'revenue' | 'unitsSold' | 'bundleRate';
type SortKey = 'revenue' | 'unitsSold' | 'unitPrice' | 'revenueShare' | 'bundleRate' | 'product';

interface CustomTreemapContentProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  index?: number;
  name?: string;
  revenue?: number;
  revenueShare?: number;
  onSelect?: (product: string) => void;
  fullProduct?: string;
}

const TreemapNode: React.FC<CustomTreemapContentProps> = ({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  index = 0,
  name = '',
  revenue = 0,
  revenueShare = 0,
  fullProduct = '',
  onSelect,
}) => {
  if (width <= 4 || height <= 4) return null;
  const fill = CHART_PALETTE[index % CHART_PALETTE.length];
  const showTitle = width > 78 && height > 38;
  const showStats = width > 90 && height > 56;

  return (
    <g
      onClick={() => fullProduct && onSelect?.(fullProduct)}
      className="cursor-pointer transition-opacity hover:opacity-90"
    >
      <rect
        x={x + 1.5}
        y={y + 1.5}
        width={Math.max(0, width - 3)}
        height={Math.max(0, height - 3)}
        rx={6}
        fill={fill}
        fillOpacity={0.9}
      />
      {showTitle && (
        <text
          x={x + 10}
          y={y + 22}
          fill="#FFFFFF"
          fontSize={12}
          fontWeight={600}
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {name.length > Math.floor(width / 7.5)
            ? `${name.slice(0, Math.max(4, Math.floor(width / 7.5) - 1))}…`
            : name}
        </text>
      )}
      {showStats && (
        <text
          x={x + 10}
          y={y + 40}
          fill="rgba(255,255,255,0.88)"
          fontSize={11}
          fontFamily="JetBrains Mono, monospace"
        >
          {formatCurrency(revenue)} · {formatPercent(revenueShare)}
        </text>
      )}
    </g>
  );
};

export const ProductsView: React.FC<ProductsViewProps> = ({
  products,
  isDark,
  onDrilldown,
}) => {
  const [chartType, setChartType] = useState<ProductChartType>('bar');
  const [barMeasure, setBarMeasure] = useState<BarMeasure>('revenue');
  const [sortKey, setSortKey] = useState<SortKey>('revenue');
  const [sortAsc, setSortAsc] = useState(false);

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';

  const avgUnitPrice = useMemo(() => {
    if (!products.length) return 0;
    return products.reduce((s, p) => s + p.unitPrice, 0) / products.length;
  }, [products]);

  const avgUnits = useMemo(() => {
    if (!products.length) return 0;
    return products.reduce((s, p) => s + p.unitsSold, 0) / products.length;
  }, [products]);

  const barData = useMemo(() => {
    return [...products].sort((a, b) => b[barMeasure] - a[barMeasure]);
  }, [products, barMeasure]);

  const treemapData = useMemo(
    () =>
      products.map((p) => ({
        name: p.shortProduct,
        fullProduct: p.product,
        size: p.revenue,
        revenue: p.revenue,
        revenueShare: p.revenueShare,
        unitsSold: p.unitsSold,
      })),
    [products]
  );

  const sortedTable = useMemo(() => {
    return [...products].sort((a, b) => {
      if (sortKey === 'product') {
        return sortAsc ? a.product.localeCompare(b.product) : b.product.localeCompare(a.product);
      }
      return sortAsc ? a[sortKey] - b[sortKey] : b[sortKey] - a[sortKey];
    });
  }, [products, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(key === 'product');
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Product Visualization Panel */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Product Portfolio Visualization
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {chartType === 'bar' &&
                'Compare every SKU side-by-side by revenue, units sold, or multi-item bundle rate.'}
              {chartType === 'scatter' &&
                'Price vs. unit volume matrix — bubble size encodes total SKU revenue; dashed lines show catalog averages.'}
              {chartType === 'treemap' &&
                'Proportional revenue footprint across the active garment catalog. Click any tile to inspect orders.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Product chart type"
              className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
            >
              {(
                [
                  { id: 'bar', label: 'Ranked Bar' },
                  { id: 'scatter', label: 'Price vs Volume' },
                  { id: 'treemap', label: 'Revenue Treemap' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setChartType(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chartType === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {chartType === 'bar' && (
              <div
                role="group"
                aria-label="Bar chart metric"
                className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
              >
                {(
                  [
                    { id: 'revenue', label: 'Revenue ($)' },
                    { id: 'unitsSold', label: 'Units Sold' },
                    { id: 'bundleRate', label: 'Bundle Rate %' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setBarMeasure(m.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      barMeasure === m.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="h-[390px] w-full pt-5">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'bar' ? (
              <BarChart
                data={barData}
                layout="vertical"
                margin={{ top: 4, right: 24, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) =>
                    barMeasure === 'revenue'
                      ? `$${v}`
                      : barMeasure === 'bundleRate'
                        ? `${v}%`
                        : String(v)
                  }
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="shortProduct"
                  width={142}
                  tick={{ fill: tickColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as ProductPerformance;
                    return (
                      <div
                        style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                        className="border rounded-lg px-3.5 py-2.5 shadow-sm text-xs space-y-1"
                      >
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {p.product}
                        </div>
                        <div className="font-mono tabular-nums text-blue-600 dark:text-blue-400 font-medium">
                          Revenue: {formatCurrencyExact(p.revenue)} ({formatPercent(p.revenueShare)})
                        </div>
                        <div className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {p.unitsSold} units @ {formatCurrencyExact(p.unitPrice)}
                        </div>
                        <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          Bundled in multi-item orders: {formatPercent(p.bundleRate)}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey={barMeasure}
                  radius={[0, 5, 5, 0]}
                  barSize={20}
                  onClick={(entry) => {
                    const product = (entry?.payload as ProductPerformance | undefined)?.product;
                    if (product) onDrilldown({ type: 'product', product });
                  }}
                  className="cursor-pointer"
                >
                  {barData.map((entry, idx) => (
                    <Cell
                      key={entry.product}
                      fill={idx === 0 ? '#1D4ED8' : idx < 3 ? '#2563EB' : '#64748B'}
                      fillOpacity={idx < 3 ? 0.95 : 0.65}
                    />
                  ))}
                </Bar>
              </BarChart>
            ) : chartType === 'scatter' ? (
              <ScatterChart margin={{ top: 16, right: 24, bottom: 20, left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis
                  type="number"
                  dataKey="unitPrice"
                  name="Unit Price"
                  unit="$"
                  domain={['dataMin - 10', 'dataMax + 10']}
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  label={{
                    value: 'Unit Price ($)',
                    position: 'insideBottom',
                    offset: -12,
                    fill: tickColor,
                    fontSize: 11,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey="unitsSold"
                  name="Units Sold"
                  domain={[0, 'dataMax + 2']}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  label={{
                    value: 'Units Sold',
                    angle: -90,
                    position: 'insideLeft',
                    fill: tickColor,
                    fontSize: 11,
                  }}
                />
                <ZAxis type="number" dataKey="revenue" range={[140, 820]} name="Revenue" />
                <ReferenceLine
                  x={avgUnitPrice}
                  stroke={isDark ? '#475569' : '#94A3B8'}
                  strokeDasharray="4 4"
                  label={{
                    value: `Avg ${formatCurrency(avgUnitPrice)}`,
                    position: 'top',
                    fill: tickColor,
                    fontSize: 10,
                  }}
                />
                <ReferenceLine
                  y={avgUnits}
                  stroke={isDark ? '#475569' : '#94A3B8'}
                  strokeDasharray="4 4"
                  label={{
                    value: `Avg ${avgUnits.toFixed(1)} units`,
                    position: 'right',
                    fill: tickColor,
                    fontSize: 10,
                  }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload as ProductPerformance;
                    return (
                      <div
                        style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                        className="border rounded-lg px-3.5 py-2.5 shadow-sm text-xs space-y-1"
                      >
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {p.product}
                        </div>
                        <div className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                          Total Revenue: {formatCurrencyExact(p.revenue)}
                        </div>
                        <div className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          Unit Price: {formatCurrencyExact(p.unitPrice)} · Units: {p.unitsSold}
                        </div>
                      </div>
                    );
                  }}
                />
                <Scatter
                  data={products}
                  onClick={(entry) => {
                    const product = (entry?.payload as ProductPerformance | undefined)?.product;
                    if (product) onDrilldown({ type: 'product', product });
                  }}
                  className="cursor-pointer"
                >
                  {products.map((entry, idx) => (
                    <Cell
                      key={entry.product}
                      fill={CHART_PALETTE[idx % CHART_PALETTE.length]}
                      fillOpacity={0.85}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            ) : (
              <Treemap
                data={treemapData}
                dataKey="size"
                aspectRatio={4 / 3}
                stroke="none"
                content={
                  <TreemapNode
                    onSelect={(product) => onDrilldown({ type: 'product', product })}
                  />
                }
              >
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const node = payload[0].payload;
                    return (
                      <div
                        style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                        className="border rounded-lg px-3 py-2 shadow-sm text-xs space-y-0.5"
                      >
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {node.fullProduct}
                        </div>
                        <div className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                          {formatCurrencyExact(node.revenue)} ({formatPercent(node.revenueShare)})
                        </div>
                        <div className="font-mono tabular-nums text-slate-500">
                          {node.unitsSold} units sold
                        </div>
                      </div>
                    );
                  }}
                />
              </Treemap>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Complete SKU Breakdown Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              SKU Performance Ledger
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Click column headers to sort · Click any row to view orders containing that item
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {sortedTable.length} products
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6">
                  <button
                    type="button"
                    onClick={() => handleSort('product')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Product
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('unitPrice')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Unit Price
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('unitsSold')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Units
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('revenue')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Revenue
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('revenueShare')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Share
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('bundleRate')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Bundle Rate
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-6 text-right">Primary Tender</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
              {sortedTable.map((row) => (
                <tr
                  key={row.product}
                  onClick={() => onDrilldown({ type: 'product', product: row.product })}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-6 font-medium text-slate-900 dark:text-slate-100">
                    {row.product}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatCurrencyExact(row.unitPrice)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {row.unitsSold}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-50">
                    {formatCurrencyExact(row.revenue)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatPercent(row.revenueShare)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatPercent(row.bundleRate, 0)}
                  </td>
                  <td className="py-3 px-6 text-right text-xs text-slate-600 dark:text-slate-400">
                    {row.topPaymentMethod}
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
