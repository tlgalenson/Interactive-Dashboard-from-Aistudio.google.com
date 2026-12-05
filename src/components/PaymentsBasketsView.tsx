import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  DrilldownSelection,
  OrderSummary,
  PaymentSummary,
  SalesLineItem,
} from '../types/sales';
import {
  buildTimeSeries,
  computeDayOfWeekSummary,
  computeProductPairs,
  formatCurrency,
  formatCurrencyExact,
  formatPercent,
  formatShortDate,
  getPaymentColor,
} from '../utils/salesAnalytics';

interface PaymentsBasketsViewProps {
  items: SalesLineItem[];
  orders: OrderSummary[];
  payments: PaymentSummary[];
  rangeStart: string;
  rangeEnd: string;
  isDark: boolean;
  onDrilldown: (selection: DrilldownSelection) => void;
}

export const PaymentsBasketsView: React.FC<PaymentsBasketsViewProps> = ({
  items,
  orders,
  payments,
  rangeStart,
  rangeEnd,
  isDark,
  onDrilldown,
}) => {
  const [periodMode, setPeriodMode] = useState<'weekly' | 'monthly'>('weekly');
  const [stackStyle, setStackStyle] = useState<'bar' | 'area'>('bar');

  const paymentMethods = useMemo(() => payments.map((p) => p.method), [payments]);

  const stackedTimeData = useMemo(() => {
    const series = buildTimeSeries(items, periodMode, rangeStart, rangeEnd);
    return series.map((pt) => {
      const row: Record<string, string | number> = {
        label: pt.label,
        fullLabel: pt.fullLabel,
        total: pt.revenue,
      };
      for (const method of paymentMethods) {
        row[method] = pt.byPayment[method] ?? 0;
      }
      return row;
    });
  }, [items, periodMode, rangeStart, rangeEnd, paymentMethods]);

  const dowData = useMemo(
    () => computeDayOfWeekSummary(items, rangeStart, rangeEnd),
    [items, rangeStart, rangeEnd]
  );

  const maxMatrixVal = useMemo(() => {
    let max = 0;
    for (const d of dowData) {
      for (const m of paymentMethods) {
        const v = d.byPayment[m] ?? 0;
        if (v > max) max = v;
      }
    }
    return Math.max(max, 1);
  }, [dowData, paymentMethods]);

  const productPairs = useMemo(() => computeProductPairs(items), [items]);

  const basketStats = useMemo(() => {
    const singleOrders = orders.filter((o) => !o.isMultiItem);
    const multiOrders = orders.filter((o) => o.isMultiItem);
    const splitOrders = orders.filter((o) => o.isSplitPayment);

    const singleRev = singleOrders.reduce((s, o) => s + o.totalRevenue, 0);
    const multiRev = multiOrders.reduce((s, o) => s + o.totalRevenue, 0);
    const totalRev = singleRev + multiRev;

    return {
      singleCount: singleOrders.length,
      multiCount: multiOrders.length,
      splitOrders,
      singleRev,
      multiRev,
      singleAov: singleOrders.length ? singleRev / singleOrders.length : 0,
      multiAov: multiOrders.length ? multiRev / multiOrders.length : 0,
      multiRevShare: totalRev ? (multiRev / totalRev) * 100 : 0,
    };
  }, [orders]);

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';

  return (
    <div className="space-y-6">
      {/* Payment Method Breakdown Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
        {payments.map((pm) => (
          <button
            key={pm.method}
            type="button"
            onClick={() => onDrilldown({ type: 'payment', method: pm.method })}
            className="p-5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer flex flex-col gap-1.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300 flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: pm.color }}
                />
                {pm.method}
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {formatPercent(pm.revenueShare)}
              </span>
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50">
              {formatCurrencyExact(pm.revenue)}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              {pm.units} items · {pm.uniqueOrders} orders · avg {formatCurrency(pm.avgItemPrice)}
            </div>
          </button>
        ))}
      </section>

      {/* Stacked Payment Evolution Over Time */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Payment Tender Mix Over Time
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Track how Credit Card, Debit Card, eWallet, and Cash revenue compose each period.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              <button
                type="button"
                onClick={() => setStackStyle('bar')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  stackStyle === 'bar'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Stacked Bars
              </button>
              <button
                type="button"
                onClick={() => setStackStyle('area')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  stackStyle === 'area'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Stacked Area
              </button>
            </div>
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              <button
                type="button"
                onClick={() => setPeriodMode('weekly')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  periodMode === 'weekly'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setPeriodMode('monthly')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  periodMode === 'monthly'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Monthly
              </button>
            </div>
          </div>
        </div>

        <div className="h-[310px] w-full pt-5">
          <ResponsiveContainer width="100%" height="100%">
            {stackStyle === 'bar' ? (
              <BarChart data={stackedTimeData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                  formatter={(value) => formatCurrencyExact(Number(value ?? 0))}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                {paymentMethods.map((method) => (
                  <Bar
                    key={method}
                    dataKey={method}
                    stackId="payment"
                    fill={getPaymentColor(method)}
                    maxBarSize={48}
                  />
                ))}
              </BarChart>
            ) : (
              <AreaChart data={stackedTimeData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                  formatter={(value) => formatCurrencyExact(Number(value ?? 0))}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                {paymentMethods.map((method) => (
                  <Area
                    key={method}
                    type="monotone"
                    dataKey={method}
                    stackId="payment"
                    stroke={getPaymentColor(method)}
                    fill={getPaymentColor(method)}
                    fillOpacity={0.38}
                  />
                ))}
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </section>

      {/* Payment x Day-of-Week Matrix + Multi-Item Basket Intelligence */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Payment x Day-of-Week Heatmap Matrix */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Payment × Day-of-Week Matrix
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Revenue concentration across tender methods by day of week
            </p>
          </div>

          <div className="mt-4 overflow-x-auto flex-1">
            <table className="w-full border-separate border-spacing-1.5 text-xs">
              <thead>
                <tr className="text-slate-500 dark:text-slate-400">
                  <th className="text-left font-medium py-1 pr-2">Tender</th>
                  {dowData.map((d) => (
                    <th key={d.day} className="text-center font-medium py-1">
                      {d.day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paymentMethods.map((method) => (
                  <tr key={method}>
                    <td className="font-medium text-slate-700 dark:text-slate-300 pr-2 whitespace-nowrap">
                      {method}
                    </td>
                    {dowData.map((d) => {
                      const val = d.byPayment[method] ?? 0;
                      const alpha = val > 0 ? Math.max(0.14, Math.min(0.92, val / maxMatrixVal)) : 0;
                      const isStrong = val / maxMatrixVal > 0.55;
                      return (
                        <td
                          key={d.day}
                          className="h-10 rounded-md text-center font-mono tabular-nums text-[11px] transition-opacity"
                          style={{
                            backgroundColor:
                              val > 0
                                ? `rgba(37, 99, 235, ${alpha.toFixed(2)})`
                                : isDark
                                  ? 'rgba(30, 41, 59, 0.5)'
                                  : 'rgba(241, 245, 249, 0.9)',
                            color: isStrong
                              ? '#FFFFFF'
                              : isDark
                                ? '#E2E8F0'
                                : val > 0
                                  ? '#0F172A'
                                  : '#94A3B8',
                          }}
                          title={`${method} on ${d.fullDay}: ${formatCurrencyExact(val)}`}
                        >
                          {val > 0 ? `$${Math.round(val)}` : '—'}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Basket & Split-Payment Intelligence */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Basket Size & Split-Tender Orders
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Single-item vs. multi-item order economics and orders split across two payment methods
            </p>
          </div>

          <div className="grid grid-cols-2 divide-x divide-slate-200 dark:divide-slate-800 py-4 border-b border-slate-100 dark:border-slate-800">
            <div className="pr-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Single-Item Orders</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-1">
                {basketStats.singleCount} orders
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                {formatCurrency(basketStats.singleRev)} · AOV {formatCurrencyExact(basketStats.singleAov)}
              </div>
            </div>
            <div className="pl-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Multi-Item Orders</div>
              <div className="text-xl font-semibold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
                {basketStats.multiCount} orders
              </div>
              <div className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                {formatCurrency(basketStats.multiRev)} ({formatPercent(basketStats.multiRevShare)}) · AOV{' '}
                {formatCurrencyExact(basketStats.multiAov)}
              </div>
            </div>
          </div>

          <div className="mt-4 flex-1">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Split-Payment Orders ({basketStats.splitOrders.length})
              </span>
              <span className="text-slate-400">Click order to inspect</span>
            </div>
            {basketStats.splitOrders.length === 0 ? (
              <p className="text-xs text-slate-400 py-4">
                No split-payment orders in the active filter slice.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[170px] overflow-y-auto pr-1">
                {basketStats.splitOrders.map((o) => (
                  <button
                    key={o.orderNumber}
                    type="button"
                    onClick={() => onDrilldown({ type: 'order', orderNumber: o.orderNumber })}
                    className="w-full py-2 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 px-1.5 rounded transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-medium text-blue-600 dark:text-blue-400">
                        {o.orderNumber}
                      </span>
                      <span className="text-slate-400 font-mono">{formatShortDate(o.date)}</span>
                      <span className="text-slate-600 dark:text-slate-300 truncate">
                        {o.paymentMethods.join(' + ')}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 shrink-0 ml-2">
                      {formatCurrencyExact(o.totalRevenue)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Product Co-Occurrence / Frequently Bought Together Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Frequently Bundled Product Pairs
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Items appearing together within the same multi-item order
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {productPairs.length} unique pairings
          </span>
        </div>

        {productPairs.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No multi-item pairings match the current filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-6">Product Pair</th>
                  <th className="py-3 px-4 text-right">Co-Occurrences</th>
                  <th className="py-3 px-4 text-right">Combined Value</th>
                  <th className="py-3 px-6 text-right">Orders</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {productPairs.map((pair) => (
                  <tr
                    key={`${pair.productA}-${pair.productB}`}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-6 text-slate-900 dark:text-slate-100">
                      <span className="font-medium">{pair.productA}</span>
                      <span className="text-slate-400 mx-2">+</span>
                      <span className="font-medium">{pair.productB}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {pair.count}×
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-50">
                      {formatCurrencyExact(pair.combinedRevenue)}
                    </td>
                    <td className="py-3 px-6 text-right">
                      <div className="inline-flex items-center gap-2 flex-wrap justify-end">
                        {pair.orders.map((orderId) => (
                          <button
                            key={orderId}
                            type="button"
                            onClick={() => onDrilldown({ type: 'order', orderNumber: orderId })}
                            className="font-mono text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            {orderId}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
