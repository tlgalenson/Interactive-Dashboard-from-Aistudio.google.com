export type PaymentMethod = 'Credit Card' | 'Debit Card' | 'eWallet' | 'Cash' | string;

export interface SalesLineItem {
  id: string;
  orderNumber: string;
  product: string;
  shortProduct: string;
  price: number;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  monthKey: string; // YYYY-MM
  monthLabel: string; // Aug 2025
  dayOfWeekIndex: number; // 0 = Mon, ..., 6 = Sun
  dayOfWeekLabel: string; // Mon..Sun
  weekStart: string; // YYYY-MM-DD (Monday)
  weekLabel: string; // e.g., Aug 11
  orderItemCount: number;
  isMultiItemOrder: boolean;
  isSplitPaymentOrder: boolean;
}

export interface OrderSummary {
  orderNumber: string;
  date: string;
  items: SalesLineItem[];
  totalRevenue: number;
  itemCount: number;
  paymentMethods: string[];
  isMultiItem: boolean;
  isSplitPayment: boolean;
}

export interface FilterState {
  startDate: string;
  endDate: string;
  paymentMethods: string[]; // empty = all
  product: string; // 'ALL' or product name
  basketType: 'ALL' | 'SINGLE' | 'MULTI';
}

export interface KpiSummary {
  totalRevenue: number;
  unitsSold: number;
  uniqueOrders: number;
  avgOrderValue: number;
  avgItemPrice: number;
  multiItemOrders: number;
  multiItemOrderRate: number;
  splitPaymentOrders: number;
  activeDays: number;
  avgDailyRevenue: number;
  peakDay: { date: string; revenue: number; units: number } | null;
  topProduct: { product: string; revenue: number; units: number } | null;
  topPayment: { method: string; revenue: number; share: number } | null;
}

export interface TimeSeriesPoint {
  key: string;
  label: string;
  fullLabel: string;
  revenue: number;
  cumulativeRevenue: number;
  movingAvg7d: number;
  units: number;
  orders: number;
  avgOrderValue: number;
  byPayment: Record<string, number>;
}

export interface ProductPerformance {
  product: string;
  shortProduct: string;
  unitPrice: number;
  unitsSold: number;
  revenue: number;
  revenueShare: number;
  uniqueOrders: number;
  bundledUnits: number;
  bundleRate: number;
  topPaymentMethod: string;
  paymentBreakdown: Record<string, number>;
  firstSold: string;
  lastSold: string;
}

export interface PaymentSummary {
  method: string;
  revenue: number;
  revenueShare: number;
  units: number;
  uniqueOrders: number;
  avgItemPrice: number;
  color: string;
}

export interface DayOfWeekSummary {
  dayIndex: number;
  day: string;
  fullDay: string;
  revenue: number;
  units: number;
  orders: number;
  avgOrderValue: number;
  calendarDayCount: number;
  avgDailyRevenue: number;
  byPayment: Record<string, number>;
}

export interface ProductPair {
  productA: string;
  productB: string;
  shortA: string;
  shortB: string;
  count: number;
  combinedRevenue: number;
  orders: string[];
}

export type DashboardView =
  | 'overview'
  | 'products'
  | 'trends'
  | 'payments'
  | 'explorer'
  | 'transactions';

export type DrilldownSelection =
  | { type: 'order'; orderNumber: string }
  | { type: 'product'; product: string }
  | { type: 'date'; date: string }
  | { type: 'payment'; method: string }
  | null;
