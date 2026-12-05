import {
  DayOfWeekSummary,
  FilterState,
  KpiSummary,
  OrderSummary,
  PaymentSummary,
  ProductPair,
  ProductPerformance,
  SalesLineItem,
  TimeSeriesPoint,
} from '../types/sales';

export const DEFAULT_CSV_URL = '/assets/aistudio/Sales_data_3059f851.csv';

export const PAYMENT_COLORS: Record<string, string> = {
  'Credit Card': '#2563EB', // Cobalt
  'Debit Card': '#0D9488', // Teal
  eWallet: '#D97706', // Amber
  Cash: '#6366F1', // Indigo
};

export const CHART_PALETTE = [
  '#2563EB',
  '#0D9488',
  '#D97706',
  '#6366F1',
  '#0284C7',
  '#059669',
  '#DC2626',
  '#7C3AED',
  '#EA580C',
  '#4F46E5',
  '#0891B2',
  '#475569',
];

const SHORT_PRODUCT_MAP: Record<string, string> = {
  'Slim-Fit Denim Jeans': 'Slim-Fit Jeans',
  'Technical Performance Joggers': 'Perf. Joggers',
  'Classic Fit Chinos': 'Classic Chinos',
  'Flannel-Lined Canvas Work Pants': 'Canvas Work Pants',
  'Double-Pleated Khaki Trousers': 'Khaki Trousers',
  'Relaxed Fit Corduroy Trousers': 'Corduroy Trousers',
  'Multi-Pocket Cargo Shorts': 'Cargo Shorts',
  'Premium Tailored Trousers': 'Tailored Trousers',
  'Classic Denim Overalls': 'Denim Overalls',
  'Drawstring Linen Trousers': 'Linen Trousers',
  'Tailored Wool Dress Trousers': 'Wool Dress Trousers',
  'Striped Seersucker Trousers': 'Seersucker Trousers',
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function getPaymentColor(method: string): string {
  if (PAYMENT_COLORS[method]) return PAYMENT_COLORS[method];
  let hash = 0;
  for (let i = 0; i < method.length; i++) {
    hash = method.charCodeAt(i) + ((hash << 5) - hash);
  }
  return CHART_PALETTE[Math.abs(hash) % CHART_PALETTE.length];
}

export function shortenProductName(name: string): string {
  if (SHORT_PRODUCT_MAP[name]) return SHORT_PRODUCT_MAP[name];
  return name.length > 22 ? `${name.slice(0, 20)}...` : name;
}

export function roundMoney(val: number): number {
  return Math.round(val * 100) / 100;
}

export function formatCurrency(val: number, showDecimals = false): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(val);
}

export function formatCurrencyExact(val: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

export function formatPercent(val: number, decimals = 1): string {
  return `${val.toFixed(decimals)}%`;
}

export function parseDateParts(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function formatShortDate(dateStr: string): string {
  const { month, day } = parseDateParts(dateStr);
  return `${MONTH_NAMES[month - 1]} ${day}`;
}

export function formatFullDate(dateStr: string): string {
  const { year, month, day } = parseDateParts(dateStr);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const monIndex = (utc.getUTCDay() + 6) % 7;
  return `${DAY_SHORT[monIndex]}, ${MONTH_NAMES[month - 1]} ${day}, ${year}`;
}

export function getMondayOfWeek(dateStr: string): string {
  const { year, month, day } = parseDateParts(dateStr);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeekMon0 = (utc.getUTCDay() + 6) % 7;
  utc.setUTCDate(utc.getUTCDate() - dayOfWeekMon0);
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function enumerateCalendarDays(startDate: string, endDate: string): string[] {
  if (!startDate || !endDate || startDate > endDate) return [];
  const start = parseDateParts(startDate);
  const end = parseDateParts(endDate);
  const curr = new Date(Date.UTC(start.year, start.month - 1, start.day));
  const last = new Date(Date.UTC(end.year, end.month - 1, end.day));
  const result: string[] = [];
  let safety = 0;
  while (curr <= last && safety < 1500) {
    const y = curr.getUTCFullYear();
    const m = String(curr.getUTCMonth() + 1).padStart(2, '0');
    const d = String(curr.getUTCDate()).padStart(2, '0');
    result.push(`${y}-${m}-${d}`);
    curr.setUTCDate(curr.getUTCDate() + 1);
    safety++;
  }
  return result;
}

function parseCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export interface CsvColumnMapping {
  orderNumber: string; // header name or '__AUTO__'
  product: string;
  price: string;
  date: string;
  paymentMethod: string; // header name or '__NONE__'
}

export interface CsvInspectionResult {
  headers: string[];
  rawRows: string[][];
  suggestedMapping: CsvColumnMapping;
}

export interface CsvParseResult {
  items: SalesLineItem[];
  totalRows: number;
  skippedRows: number;
}

const MONTH_LOOKUP: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

export function normalizeDateString(raw: string): string | null {
  const cleaned = raw.trim().replace(/^["']|["']$/g, '');
  if (!cleaned) return null;

  // YYYY-MM-DD or YYYY/MM/DD (optionally with trailing time e.g. 2025-08-15T12:00:00Z or 2025-08-15 12:00)
  const isoMatch = cleaned.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // MM/DD/YYYY or M/D/YY (US format)
  const usMatch = cleaned.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})(?:\s.*)?$/);
  if (usMatch) {
    const first = Number(usMatch[1]);
    const second = Number(usMatch[2]);
    let y = Number(usMatch[3]);
    if (y < 100) y += y >= 70 ? 1900 : 2000;
    // If first > 12 and second <= 12, treat as DD/MM/YYYY
    const m = first > 12 && second <= 12 ? second : first;
    const d = first > 12 && second <= 12 ? first : second;
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  // Natural month name: "Aug 15, 2025" or "15 Aug 2025"
  const textMatch1 = cleaned.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (textMatch1) {
    const m = MONTH_LOOKUP[textMatch1[1].toLowerCase()];
    const d = Number(textMatch1[2]);
    const y = Number(textMatch1[3]);
    if (m && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  const textMatch2 = cleaned.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/);
  if (textMatch2) {
    const d = Number(textMatch2[1]);
    const m = MONTH_LOOKUP[textMatch2[2].toLowerCase()];
    const y = Number(textMatch2[3]);
    if (m && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    }
  }

  return null;
}

export function inspectCsv(csvText: string): CsvInspectionResult {
  const cleanedText = csvText.replace(/^\uFEFF/, ''); // strip UTF-8 BOM
  const lines = cleanedText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    throw new Error('CSV file must include a header row and at least one data row.');
  }

  const headers = parseCsvRow(lines[0]);
  if (headers.length < 2) {
    throw new Error('CSV header row must contain comma-separated columns.');
  }

  const rawRows = lines.slice(1).map((line) => parseCsvRow(line));
  const lower = headers.map((h) => h.toLowerCase());

  const findHeader = (matchers: string[]): string => {
    for (const m of matchers) {
      const idx = lower.findIndex((h) => h.includes(m));
      if (idx !== -1) return headers[idx];
    }
    return '';
  };

  const orderHeader = findHeader(['order', 'invoice', 'receipt', 'transaction', 'txn', 'id']);
  const productHeader = findHeader(['product', 'item', 'sku', 'name', 'description', 'title', 'category']);
  const priceHeader = findHeader(['price', 'amount', 'revenue', 'total', 'sales', 'cost', 'value']);
  const dateHeader = findHeader(['date', 'day', 'time', 'created', 'timestamp']);
  const paymentHeader = findHeader(['payment', 'tender', 'method', 'pay', 'channel', 'card']);

  return {
    headers,
    rawRows,
    suggestedMapping: {
      orderNumber: orderHeader || '__AUTO__',
      product: productHeader || headers[0] || '',
      price: priceHeader || headers[Math.min(1, headers.length - 1)] || '',
      date: dateHeader || headers[Math.min(2, headers.length - 1)] || '',
      paymentMethod: paymentHeader || '__NONE__',
    },
  };
}

export function parseSalesCsvWithMapping(
  inspection: CsvInspectionResult,
  mapping: CsvColumnMapping
): CsvParseResult {
  const { headers, rawRows } = inspection;

  const orderIdx = mapping.orderNumber === '__AUTO__' ? -1 : headers.indexOf(mapping.orderNumber);
  const productIdx = headers.indexOf(mapping.product);
  const priceIdx = headers.indexOf(mapping.price);
  const dateIdx = headers.indexOf(mapping.date);
  const paymentIdx = mapping.paymentMethod === '__NONE__' ? -1 : headers.indexOf(mapping.paymentMethod);

  if (productIdx === -1 || priceIdx === -1 || dateIdx === -1) {
    throw new Error('Please map columns for Product, Price, and Date.');
  }

  const rawItems: Array<{
    orderNumber: string;
    product: string;
    price: number;
    date: string;
    paymentMethod: string;
  }> = [];

  let skippedRows = 0;

  for (let i = 0; i < rawRows.length; i++) {
    const cols = rawRows[i];
    const orderNumber =
      orderIdx === -1 ? `ORD-${String(i + 1).padStart(4, '0')}` : (cols[orderIdx] ?? '').trim();
    const product = (cols[productIdx] ?? '').trim();
    const rawPrice = (cols[priceIdx] ?? '').replace(/[$€£¥,\s]/g, '');
    const price = roundMoney(parseFloat(rawPrice));
    const normalizedDate = normalizeDateString(cols[dateIdx] ?? '');
    const paymentMethod =
      paymentIdx === -1
        ? 'Unspecified'
        : (cols[paymentIdx] ?? '').trim() || 'Unspecified';

    if (!orderNumber || !product || Number.isNaN(price) || !normalizedDate) {
      skippedRows++;
      continue;
    }

    rawItems.push({ orderNumber, product, price, date: normalizedDate, paymentMethod });
  }

  if (rawItems.length === 0) {
    throw new Error(
      'No valid sales rows could be parsed with the selected columns. Check that Price contains numbers and Date uses a recognizable date format.'
    );
  }

  // First pass: aggregate order metadata
  const orderItemCounts = new Map<string, number>();
  const orderPaymentSets = new Map<string, Set<string>>();

  for (const row of rawItems) {
    orderItemCounts.set(row.orderNumber, (orderItemCounts.get(row.orderNumber) ?? 0) + 1);
    if (!orderPaymentSets.has(row.orderNumber)) {
      orderPaymentSets.set(row.orderNumber, new Set());
    }
    orderPaymentSets.get(row.orderNumber)!.add(row.paymentMethod);
  }

  const items: SalesLineItem[] = rawItems.map((row, idx) => {
    const { year, month, day } = parseDateParts(row.date);
    const utc = new Date(Date.UTC(year, month - 1, day));
    const dayOfWeekIndex = (utc.getUTCDay() + 6) % 7; // Mon=0..Sun=6
    const weekStart = getMondayOfWeek(row.date);
    const orderItemCount = orderItemCounts.get(row.orderNumber) ?? 1;
    const paymentCount = orderPaymentSets.get(row.orderNumber)?.size ?? 1;

    return {
      id: `${row.orderNumber}-${idx}-${row.date}`,
      orderNumber: row.orderNumber,
      product: row.product,
      shortProduct: shortenProductName(row.product),
      price: row.price,
      date: row.date,
      paymentMethod: row.paymentMethod,
      year,
      month,
      day,
      monthKey: `${year}-${String(month).padStart(2, '0')}`,
      monthLabel: `${MONTH_NAMES[month - 1]} ${year}`,
      dayOfWeekIndex,
      dayOfWeekLabel: DAY_SHORT[dayOfWeekIndex],
      weekStart,
      weekLabel: formatShortDate(weekStart),
      orderItemCount,
      isMultiItemOrder: orderItemCount > 1,
      isSplitPaymentOrder: paymentCount > 1,
    };
  });

  return {
    items,
    totalRows: rawRows.length,
    skippedRows,
  };
}

export function rebuildOrderMetadata(items: SalesLineItem[]): SalesLineItem[] {
  const orderItemCounts = new Map<string, number>();
  const orderPaymentSets = new Map<string, Set<string>>();

  for (const row of items) {
    orderItemCounts.set(row.orderNumber, (orderItemCounts.get(row.orderNumber) ?? 0) + 1);
    if (!orderPaymentSets.has(row.orderNumber)) {
      orderPaymentSets.set(row.orderNumber, new Set());
    }
    orderPaymentSets.get(row.orderNumber)!.add(row.paymentMethod);
  }

  return items.map((row, idx) => {
    const orderItemCount = orderItemCounts.get(row.orderNumber) ?? 1;
    const paymentCount = orderPaymentSets.get(row.orderNumber)?.size ?? 1;
    return {
      ...row,
      id: `${row.orderNumber}-${idx}-${row.date}`,
      orderItemCount,
      isMultiItemOrder: orderItemCount > 1,
      isSplitPaymentOrder: paymentCount > 1,
    };
  });
}

export function parseSalesCsv(csvText: string): SalesLineItem[] {
  const inspection = inspectCsv(csvText);
  return parseSalesCsvWithMapping(inspection, inspection.suggestedMapping).items;
}

export function filterSalesItems(items: SalesLineItem[], filters: FilterState): SalesLineItem[] {
  return items.filter((item) => {
    if (filters.startDate && item.date < filters.startDate) return false;
    if (filters.endDate && item.date > filters.endDate) return false;
    if (filters.paymentMethods.length > 0 && !filters.paymentMethods.includes(item.paymentMethod)) {
      return false;
    }
    if (filters.product !== 'ALL' && item.product !== filters.product) return false;
    if (filters.basketType === 'SINGLE' && item.isMultiItemOrder) return false;
    if (filters.basketType === 'MULTI' && !item.isMultiItemOrder) return false;
    return true;
  });
}

export function groupOrders(items: SalesLineItem[]): OrderSummary[] {
  const map = new Map<string, SalesLineItem[]>();
  for (const item of items) {
    const existing = map.get(item.orderNumber);
    if (existing) {
      existing.push(item);
    } else {
      map.set(item.orderNumber, [item]);
    }
  }

  return Array.from(map.entries())
    .map(([orderNumber, orderItems]) => {
      const totalRevenue = roundMoney(orderItems.reduce((sum, x) => sum + x.price, 0));
      const paymentMethods = Array.from(new Set(orderItems.map((x) => x.paymentMethod)));
      return {
        orderNumber,
        date: orderItems[0].date,
        items: orderItems,
        totalRevenue,
        itemCount: orderItems.length,
        paymentMethods,
        isMultiItem: orderItems.length > 1,
        isSplitPayment: paymentMethods.length > 1,
      };
    })
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.orderNumber.localeCompare(a.orderNumber);
    });
}

export function computeKpis(items: SalesLineItem[]): KpiSummary {
  if (items.length === 0) {
    return {
      totalRevenue: 0,
      unitsSold: 0,
      uniqueOrders: 0,
      avgOrderValue: 0,
      avgItemPrice: 0,
      multiItemOrders: 0,
      multiItemOrderRate: 0,
      splitPaymentOrders: 0,
      activeDays: 0,
      avgDailyRevenue: 0,
      peakDay: null,
      topProduct: null,
      topPayment: null,
    };
  }

  const totalRevenue = roundMoney(items.reduce((sum, x) => sum + x.price, 0));
  const unitsSold = items.length;
  const orders = groupOrders(items);
  const uniqueOrders = orders.length;
  const avgOrderValue = uniqueOrders > 0 ? roundMoney(totalRevenue / uniqueOrders) : 0;
  const avgItemPrice = unitsSold > 0 ? roundMoney(totalRevenue / unitsSold) : 0;
  const multiItemOrders = orders.filter((o) => o.isMultiItem).length;
  const multiItemOrderRate = uniqueOrders > 0 ? (multiItemOrders / uniqueOrders) * 100 : 0;
  const splitPaymentOrders = orders.filter((o) => o.isSplitPayment).length;

  const dayMap = new Map<string, { revenue: number; units: number }>();
  const productMap = new Map<string, { revenue: number; units: number }>();
  const paymentMap = new Map<string, number>();

  for (const item of items) {
    const d = dayMap.get(item.date) ?? { revenue: 0, units: 0 };
    d.revenue = roundMoney(d.revenue + item.price);
    d.units += 1;
    dayMap.set(item.date, d);

    const p = productMap.get(item.product) ?? { revenue: 0, units: 0 };
    p.revenue = roundMoney(p.revenue + item.price);
    p.units += 1;
    productMap.set(item.product, p);

    paymentMap.set(item.paymentMethod, roundMoney((paymentMap.get(item.paymentMethod) ?? 0) + item.price));
  }

  const activeDays = dayMap.size;
  const avgDailyRevenue = activeDays > 0 ? roundMoney(totalRevenue / activeDays) : 0;

  let peakDay: KpiSummary['peakDay'] = null;
  for (const [date, stats] of dayMap.entries()) {
    if (!peakDay || stats.revenue > peakDay.revenue) {
      peakDay = { date, revenue: stats.revenue, units: stats.units };
    }
  }

  let topProduct: KpiSummary['topProduct'] = null;
  for (const [product, stats] of productMap.entries()) {
    if (!topProduct || stats.revenue > topProduct.revenue) {
      topProduct = { product, revenue: stats.revenue, units: stats.units };
    }
  }

  let topPayment: KpiSummary['topPayment'] = null;
  for (const [method, revenue] of paymentMap.entries()) {
    if (!topPayment || revenue > topPayment.revenue) {
      topPayment = {
        method,
        revenue,
        share: totalRevenue > 0 ? (revenue / totalRevenue) * 100 : 0,
      };
    }
  }

  return {
    totalRevenue,
    unitsSold,
    uniqueOrders,
    avgOrderValue,
    avgItemPrice,
    multiItemOrders,
    multiItemOrderRate,
    splitPaymentOrders,
    activeDays,
    avgDailyRevenue,
    peakDay,
    topProduct,
    topPayment,
  };
}

export function buildTimeSeries(
  items: SalesLineItem[],
  granularity: 'daily' | 'weekly' | 'monthly',
  rangeStart?: string,
  rangeEnd?: string
): TimeSeriesPoint[] {
  if (items.length === 0) return [];

  const sortedDates = items.map((i) => i.date).sort();
  const minDate = rangeStart || sortedDates[0];
  const maxDate = rangeEnd || sortedDates[sortedDates.length - 1];

  const bucketMap = new Map<
    string,
    {
      label: string;
      fullLabel: string;
      revenue: number;
      units: number;
      orderSet: Set<string>;
      byPayment: Record<string, number>;
    }
  >();

  if (granularity === 'daily') {
    const allDays = enumerateCalendarDays(minDate, maxDate);
    for (const d of allDays) {
      bucketMap.set(d, {
        label: formatShortDate(d),
        fullLabel: formatFullDate(d),
        revenue: 0,
        units: 0,
        orderSet: new Set(),
        byPayment: {},
      });
    }
  } else if (granularity === 'weekly') {
    const allDays = enumerateCalendarDays(minDate, maxDate);
    for (const d of allDays) {
      const ws = getMondayOfWeek(d);
      if (!bucketMap.has(ws)) {
        bucketMap.set(ws, {
          label: `Wk ${formatShortDate(ws)}`,
          fullLabel: `Week of ${formatFullDate(ws)}`,
          revenue: 0,
          units: 0,
          orderSet: new Set(),
          byPayment: {},
        });
      }
    }
  } else {
    const allDays = enumerateCalendarDays(minDate, maxDate);
    for (const d of allDays) {
      const { year, month } = parseDateParts(d);
      const mk = `${year}-${String(month).padStart(2, '0')}`;
      if (!bucketMap.has(mk)) {
        const ml = `${MONTH_NAMES[month - 1]} ${year}`;
        bucketMap.set(mk, {
          label: ml,
          fullLabel: ml,
          revenue: 0,
          units: 0,
          orderSet: new Set(),
          byPayment: {},
        });
      }
    }
  }

  for (const item of items) {
    const key =
      granularity === 'daily'
        ? item.date
        : granularity === 'weekly'
          ? item.weekStart
          : item.monthKey;

    let bucket = bucketMap.get(key);
    if (!bucket) {
      bucket = {
        label: granularity === 'monthly' ? item.monthLabel : formatShortDate(key),
        fullLabel: granularity === 'monthly' ? item.monthLabel : formatFullDate(key),
        revenue: 0,
        units: 0,
        orderSet: new Set(),
        byPayment: {},
      };
      bucketMap.set(key, bucket);
    }

    bucket.revenue = roundMoney(bucket.revenue + item.price);
    bucket.units += 1;
    bucket.orderSet.add(item.orderNumber);
    bucket.byPayment[item.paymentMethod] = roundMoney(
      (bucket.byPayment[item.paymentMethod] ?? 0) + item.price
    );
  }

  const keys = Array.from(bucketMap.keys()).sort();
  let cumulative = 0;
  const points: TimeSeriesPoint[] = [];

  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const b = bucketMap.get(k)!;
    cumulative = roundMoney(cumulative + b.revenue);
    const orders = b.orderSet.size;
    points.push({
      key: k,
      label: b.label,
      fullLabel: b.fullLabel,
      revenue: b.revenue,
      cumulativeRevenue: cumulative,
      movingAvg7d: 0,
      units: b.units,
      orders,
      avgOrderValue: orders > 0 ? roundMoney(b.revenue / orders) : 0,
      byPayment: b.byPayment,
    });
  }

  // Calculate 7-point rolling moving average (trailing window up to 7)
  for (let i = 0; i < points.length; i++) {
    const startIdx = Math.max(0, i - 6);
    let sum = 0;
    for (let j = startIdx; j <= i; j++) {
      sum += points[j].revenue;
    }
    points[i].movingAvg7d = roundMoney(sum / (i - startIdx + 1));
  }

  return points;
}

export function computeProductPerformance(items: SalesLineItem[]): ProductPerformance[] {
  const totalRevenue = items.reduce((s, x) => s + x.price, 0);
  const map = new Map<
    string,
    {
      product: string;
      shortProduct: string;
      unitPrice: number;
      unitsSold: number;
      revenue: number;
      orderSet: Set<string>;
      bundledUnits: number;
      paymentBreakdown: Record<string, number>;
      firstSold: string;
      lastSold: string;
    }
  >();

  for (const item of items) {
    let entry = map.get(item.product);
    if (!entry) {
      entry = {
        product: item.product,
        shortProduct: item.shortProduct,
        unitPrice: item.price,
        unitsSold: 0,
        revenue: 0,
        orderSet: new Set(),
        bundledUnits: 0,
        paymentBreakdown: {},
        firstSold: item.date,
        lastSold: item.date,
      };
      map.set(item.product, entry);
    }

    entry.unitsSold += 1;
    entry.revenue = roundMoney(entry.revenue + item.price);
    entry.orderSet.add(item.orderNumber);
    if (item.isMultiItemOrder) entry.bundledUnits += 1;
    entry.paymentBreakdown[item.paymentMethod] = roundMoney(
      (entry.paymentBreakdown[item.paymentMethod] ?? 0) + item.price
    );
    if (item.date < entry.firstSold) entry.firstSold = item.date;
    if (item.date > entry.lastSold) entry.lastSold = item.date;
  }

  return Array.from(map.values())
    .map((e) => {
      let topPaymentMethod = '—';
      let topPaymentVal = -1;
      for (const [m, v] of Object.entries(e.paymentBreakdown)) {
        if (v > topPaymentVal) {
          topPaymentVal = v;
          topPaymentMethod = m;
        }
      }
      return {
        product: e.product,
        shortProduct: e.shortProduct,
        unitPrice: roundMoney(e.revenue / e.unitsSold),
        unitsSold: e.unitsSold,
        revenue: e.revenue,
        revenueShare: totalRevenue > 0 ? (e.revenue / totalRevenue) * 100 : 0,
        uniqueOrders: e.orderSet.size,
        bundledUnits: e.bundledUnits,
        bundleRate: e.unitsSold > 0 ? (e.bundledUnits / e.unitsSold) * 100 : 0,
        topPaymentMethod,
        paymentBreakdown: e.paymentBreakdown,
        firstSold: e.firstSold,
        lastSold: e.lastSold,
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

export function computePaymentSummary(items: SalesLineItem[]): PaymentSummary[] {
  const totalRevenue = items.reduce((s, x) => s + x.price, 0);
  const map = new Map<string, { revenue: number; units: number; orderSet: Set<string> }>();

  for (const item of items) {
    const entry = map.get(item.paymentMethod) ?? { revenue: 0, units: 0, orderSet: new Set() };
    entry.revenue = roundMoney(entry.revenue + item.price);
    entry.units += 1;
    entry.orderSet.add(item.orderNumber);
    map.set(item.paymentMethod, entry);
  }

  return Array.from(map.entries())
    .map(([method, stats]) => ({
      method,
      revenue: stats.revenue,
      revenueShare: totalRevenue > 0 ? (stats.revenue / totalRevenue) * 100 : 0,
      units: stats.units,
      uniqueOrders: stats.orderSet.size,
      avgItemPrice: stats.units > 0 ? roundMoney(stats.revenue / stats.units) : 0,
      color: getPaymentColor(method),
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function computeDayOfWeekSummary(
  items: SalesLineItem[],
  rangeStart?: string,
  rangeEnd?: string
): DayOfWeekSummary[] {
  const calendarDayCounts = [0, 0, 0, 0, 0, 0, 0];
  if (rangeStart && rangeEnd) {
    for (const d of enumerateCalendarDays(rangeStart, rangeEnd)) {
      const { year, month, day } = parseDateParts(d);
      const utc = new Date(Date.UTC(year, month - 1, day));
      const idx = (utc.getUTCDay() + 6) % 7;
      calendarDayCounts[idx] += 1;
    }
  }

  const buckets = DAY_SHORT.map((day, idx) => ({
    dayIndex: idx,
    day,
    fullDay: DAY_FULL[idx],
    revenue: 0,
    units: 0,
    orderSet: new Set<string>(),
    byPayment: {} as Record<string, number>,
  }));

  for (const item of items) {
    const b = buckets[item.dayOfWeekIndex];
    b.revenue = roundMoney(b.revenue + item.price);
    b.units += 1;
    b.orderSet.add(item.orderNumber);
    b.byPayment[item.paymentMethod] = roundMoney(
      (b.byPayment[item.paymentMethod] ?? 0) + item.price
    );
  }

  return buckets.map((b, idx) => {
    const orders = b.orderSet.size;
    const calCount = Math.max(calendarDayCounts[idx], 1);
    return {
      dayIndex: b.dayIndex,
      day: b.day,
      fullDay: b.fullDay,
      revenue: b.revenue,
      units: b.units,
      orders,
      avgOrderValue: orders > 0 ? roundMoney(b.revenue / orders) : 0,
      calendarDayCount: calendarDayCounts[idx],
      avgDailyRevenue: roundMoney(b.revenue / calCount),
      byPayment: b.byPayment,
    };
  });
}

export function computeProductPairs(items: SalesLineItem[]): ProductPair[] {
  const orders = groupOrders(items);
  const pairMap = new Map<
    string,
    {
      productA: string;
      productB: string;
      count: number;
      combinedRevenue: number;
      orders: string[];
    }
  >();

  for (const order of orders) {
    if (order.items.length < 2) continue;
    for (let i = 0; i < order.items.length; i++) {
      for (let j = i + 1; j < order.items.length; j++) {
        const a = order.items[i];
        const b = order.items[j];
        const [first, second] =
          a.product <= b.product ? [a, b] : [b, a];
        const key = `${first.product}|||${second.product}`;
        const existing = pairMap.get(key) ?? {
          productA: first.product,
          productB: second.product,
          count: 0,
          combinedRevenue: 0,
          orders: [],
        };
        existing.count += 1;
        existing.combinedRevenue = roundMoney(existing.combinedRevenue + first.price + second.price);
        existing.orders.push(order.orderNumber);
        pairMap.set(key, existing);
      }
    }
  }

  return Array.from(pairMap.values())
    .map((p) => ({
      ...p,
      shortA: shortenProductName(p.productA),
      shortB: shortenProductName(p.productB),
    }))
    .sort((a, b) => b.count - a.count || b.combinedRevenue - a.combinedRevenue);
}

export function exportItemsToCsv(items: SalesLineItem[]): string {
  const header = 'Order Number,Product,Price,Date,Payment Method';
  const rows = items.map((item) => {
    const product = item.product.includes(',') ? `"${item.product}"` : item.product;
    return `${item.orderNumber},${product},$${item.price.toFixed(2)},${item.date},${item.paymentMethod}`;
  });
  return [header, ...rows].join('\n');
}
