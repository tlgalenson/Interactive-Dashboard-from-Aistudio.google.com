import React, { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DrilldownSelection, SalesLineItem } from '../types/sales';
import {
  buildTimeSeries,
  computeDayOfWeekSummary,
  enumerateCalendarDays,
  formatCurrency,
  formatCurrencyExact,
  formatFullDate,
  formatShortDate,
  parseDateParts,
} from '../utils/salesAnalytics';

interface TrendsCalendarViewProps {
  items: SalesLineItem[];
  rangeStart: string;
  rangeEnd: string;
  isDark: boolean;
  onDrilldown: (selection: DrilldownSelection) => void;
}

const DAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const TrendsCalendarView: React.FC<TrendsCalendarViewProps> = ({
  items,
  rangeStart,
  rangeEnd,
  isDark,
  onDrilldown,
}) => {
  const [heatMetric, setHeatMetric] = useState<'revenue' | 'units'>('revenue');
  const [dowMode, setDowMode] = useState<'total' | 'avg'>('total');
  const [hoveredDay, setHoveredDay] = useState<{
    date: string;
    revenue: number;
    units: number;
    orders: number;
  } | null>(null);

  const dailySeries = useMemo(
    () => buildTimeSeries(items, 'daily', rangeStart, rangeEnd),
    [items, rangeStart, rangeEnd]
  );

  const dayOfWeekData = useMemo(
    () => computeDayOfWeekSummary(items, rangeStart, rangeEnd),
    [items, rangeStart, rangeEnd]
  );

  // Build calendar grid organized by ISO weeks (Monday..Sunday columns)
  const calendarWeeks = useMemo(() => {
    const dayLookup = new Map(dailySeries.map((d) => [d.key, d]));
    const allDays = enumerateCalendarDays(rangeStart, rangeEnd);
    if (allDays.length === 0) return [];

    const firstParts = parseDateParts(allDays[0]);
    const firstUtc = new Date(Date.UTC(firstParts.year, firstParts.month - 1, firstParts.day));
    const leadingNulls = (firstUtc.getUTCDay() + 6) % 7;

    const cells: Array<{
      date: string;
      dayNum: number;
      monthLabel: string;
      revenue: number;
      units: number;
      orders: number;
    } | null> = Array(leadingNulls).fill(null);

    for (const dateStr of allDays) {
      const { month, day } = parseDateParts(dateStr);
      const entry = dayLookup.get(dateStr);
      cells.push({
        date: dateStr,
        dayNum: day,
        monthLabel: MONTH_SHORT[month - 1],
        revenue: entry?.revenue ?? 0,
        units: entry?.units ?? 0,
        orders: entry?.orders ?? 0,
      });
    }

    while (cells.length % 7 !== 0) {
      cells.push(null);
    }

    const weeks: typeof cells[] = [];
    for (let i = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }
    return weeks;
  }, [dailySeries, rangeStart, rangeEnd]);

  const maxHeatValue = useMemo(() => {
    let max = 0;
    for (const pt of dailySeries) {
      const v = heatMetric === 'revenue' ? pt.revenue : pt.units;
      if (v > max) max = v;
    }
    return Math.max(max, 1);
  }, [dailySeries, heatMetric]);

  const getHeatCellClass = (val: number) => {
    if (val <= 0) {
      return 'bg-slate-100 dark:bg-slate-800/60 text-slate-400 dark:text-slate-600 border-slate-200/70 dark:border-slate-800';
    }
    const ratio = val / maxHeatValue;
    if (ratio < 0.25) {
      return 'bg-blue-100 dark:bg-blue-950/70 text-blue-900 dark:text-blue-200 border-blue-200 dark:border-blue-900/80';
    }
    if (ratio < 0.5) {
      return 'bg-blue-200 dark:bg-blue-900/80 text-blue-950 dark:text-blue-100 border-blue-300 dark:border-blue-800';
    }
    if (ratio < 0.78) {
      return 'bg-blue-500 dark:bg-blue-600 text-white border-blue-600 dark:border-blue-500';
    }
    return 'bg-blue-700 dark:bg-blue-500 text-white border-blue-800 dark:border-blue-400';
  };

  const gridStroke = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';

  return (
    <div className="space-y-6">
      {/* Calendar Heatmap Section */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Daily Sales Calendar Heatmap
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Intensity map across {dailySeries.length} calendar days. Click any date cell to inspect transactions for that day.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {hoveredDay && (
              <div className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                {formatShortDate(hoveredDay.date)} · {formatCurrencyExact(hoveredDay.revenue)} ·{' '}
                {hoveredDay.units} items
              </div>
            )}
            <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              <button
                type="button"
                onClick={() => setHeatMetric('revenue')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  heatMetric === 'revenue'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Revenue
              </button>
              <button
                type="button"
                onClick={() => setHeatMetric('units')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  heatMetric === 'units'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Units
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <div className="min-w-[600px]">
            <div className="grid grid-cols-[76px_repeat(7,minmax(0,1fr))] gap-2 mb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <div />
              {DAY_HEADERS.map((d) => (
                <div key={d} className="text-center">
                  {d}
                </div>
              ))}
            </div>

            <div className="space-y-2">
              {calendarWeeks.map((week, wIdx) => {
                const firstReal = week.find((c) => c !== null);
                const weekLabel = firstReal ? `${firstReal.monthLabel} ${firstReal.dayNum}` : '';
                return (
                  <div
                    key={wIdx}
                    className="grid grid-cols-[76px_repeat(7,minmax(0,1fr))] gap-2 items-center"
                  >
                    <div className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500 pr-2 text-right whitespace-nowrap">
                      {weekLabel}
                    </div>
                    {week.map((cell, cIdx) => {
                      if (!cell) {
                        return <div key={cIdx} className="h-14 rounded-lg bg-transparent" />;
                      }
                      const metricVal = heatMetric === 'revenue' ? cell.revenue : cell.units;
                      return (
                        <button
                          key={cell.date}
                          type="button"
                          onMouseEnter={() =>
                            setHoveredDay({
                              date: cell.date,
                              revenue: cell.revenue,
                              units: cell.units,
                              orders: cell.orders,
                            })
                          }
                          onMouseLeave={() => setHoveredDay(null)}
                          onClick={() => onDrilldown({ type: 'date', date: cell.date })}
                          title={`${formatFullDate(cell.date)}: ${formatCurrencyExact(cell.revenue)} (${cell.units} items)`}
                          className={`h-14 rounded-lg border px-2.5 py-1.5 flex flex-col justify-between text-left transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer ${getHeatCellClass(
                            metricVal
                          )}`}
                        >
                          <span className="text-[10px] font-mono tabular-nums opacity-80">
                            {cell.dayNum === 1 ? `${cell.monthLabel} 1` : cell.dayNum}
                          </span>
                          <span className="text-xs font-mono tabular-nums font-semibold truncate">
                            {metricVal > 0
                              ? heatMetric === 'revenue'
                                ? formatCurrency(cell.revenue)
                                : `${cell.units}u`
                              : '—'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Intensity Scale Legend */}
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Low to peak daily {heatMetric === 'revenue' ? 'revenue' : 'unit volume'}</span>
              <div className="flex items-center gap-1.5">
                <span>$0</span>
                <span className="w-4 h-3 rounded-xs bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700" />
                <span className="w-4 h-3 rounded-xs bg-blue-100 dark:bg-blue-950" />
                <span className="w-4 h-3 rounded-xs bg-blue-200 dark:bg-blue-900" />
                <span className="w-4 h-3 rounded-xs bg-blue-500" />
                <span className="w-4 h-3 rounded-xs bg-blue-700 dark:bg-blue-500" />
                <span className="font-mono tabular-nums">
                  {heatMetric === 'revenue' ? formatCurrency(maxHeatValue) : `${maxHeatValue}u`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom 2-Column Analytical Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* 7-Day Rolling Moving Average vs Daily Revenue */}
        <section className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Daily Revenue vs. 7-Day Rolling Average
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Bars display actual daily revenue; the teal curve tracks the trailing 7-day moving average.
            </p>
          </div>
          <div className="h-[290px] w-full pt-4 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={dailySeries}
                margin={{ top: 8, right: 12, left: 0, bottom: 0 }}
                onClick={(state) => {
                  const idx = Number(state?.activeTooltipIndex);
                  const pt = Number.isInteger(idx) ? dailySeries[idx] : undefined;
                  if (pt?.key) {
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
                  minTickGap={24}
                />
                <YAxis
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={50}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload;
                    return (
                      <div
                        style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                        className="border rounded-lg px-3.5 py-2.5 shadow-sm text-xs space-y-1"
                      >
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {pt.fullLabel}
                        </div>
                        <div className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                          Daily: {formatCurrencyExact(pt.revenue)} ({pt.units} items)
                        </div>
                        <div className="font-mono tabular-nums text-teal-600 dark:text-teal-400">
                          7-Day Avg: {formatCurrencyExact(pt.movingAvg7d)}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="revenue"
                  fill="#2563EB"
                  fillOpacity={0.35}
                  radius={[3, 3, 0, 0]}
                  className="cursor-pointer"
                />
                <Line
                  type="monotone"
                  dataKey="movingAvg7d"
                  stroke="#0D9488"
                  strokeWidth={2.25}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Day of Week Performance */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Day-of-Week Cadence
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Revenue bars overlaid with average order value
              </p>
            </div>
            <div className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-800/80 rounded-md shrink-0">
              <button
                type="button"
                onClick={() => setDowMode('total')}
                className={`px-2 py-1 text-xs font-medium rounded cursor-pointer ${
                  dowMode === 'total'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Total
              </button>
              <button
                type="button"
                onClick={() => setDowMode('avg')}
                className={`px-2 py-1 text-xs font-medium rounded cursor-pointer ${
                  dowMode === 'avg'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Avg/Day
              </button>
            </div>
          </div>

          <div className="h-[290px] w-full pt-4 flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dayOfWeekData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={50}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fill: '#D97706', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload;
                    return (
                      <div
                        style={{ backgroundColor: tooltipBg, borderColor: tooltipBorder }}
                        className="border rounded-lg px-3.5 py-2.5 shadow-sm text-xs space-y-1"
                      >
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {row.fullDay}
                        </div>
                        <div className="font-mono tabular-nums text-blue-600 dark:text-blue-400">
                          Total: {formatCurrencyExact(row.revenue)} ({row.orders} orders)
                        </div>
                        <div className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          Avg per {row.day}: {formatCurrencyExact(row.avgDailyRevenue)}
                        </div>
                        <div className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                          Avg Order Value: {formatCurrencyExact(row.avgOrderValue)}
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey={dowMode === 'total' ? 'revenue' : 'avgDailyRevenue'}
                  fill="#2563EB"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="avgOrderValue"
                  stroke="#D97706"
                  strokeWidth={2}
                  dot={{ r: 3.5, fill: '#D97706', strokeWidth: 0 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
};
