export interface SaleRecord {
  id: string;
  orderNumber: string;
  product: string;
  price: number;
  date: string; // YYYY-MM-DD
  paymentMethod: string;
}

export interface OrderSummary {
  orderNumber: string;
  date: string;
  items: SaleRecord[];
  itemCount: number;
  totalRevenue: number;
  paymentMethods: string[];
  isSplitPayment: boolean;
  isMultiItem: boolean;
}

export type OrderTypeFilter = 'all' | 'single' | 'multi';

export interface DashboardFilters {
  startDate: string;
  endDate: string;
  paymentMethod: string; // 'ALL' or exact payment method
  product: string; // 'ALL' or exact product
  orderType: OrderTypeFilter;
  searchQuery: string;
}

export type NavSection = 'overview' | 'studio' | 'products' | 'payments' | 'ledger';

export type StudioLens =
  | 'trend'
  | 'scatter'
  | 'treemap'
  | 'weekday'
  | 'stacked'
  | 'matrix'
  | 'calendar'
  | 'baskets';

export type TimeGranularity = 'daily' | 'weekly' | 'monthly';

export interface KpiMetrics {
  totalRevenue: number;
  uniqueOrders: number;
  unitsSold: number;
  averageOrderValue: number;
  averageItemPrice: number;
  multiItemOrders: number;
  multiItemRate: number;
  splitPaymentOrders: number;
  peakDay: { date: string; revenue: number; units: number } | null;
  topProduct: { product: string; revenue: number; units: number } | null;
  activeDays: number;
  totalSpanDays: number;
  dailyRunRate: number;
}

export interface TimeSeriesPoint {
  key: string;
  label: string;
  shortLabel: string;
  dateRange: string;
  revenue: number;
  units: number;
  orders: number;
  avgOrderValue: number;
  cumulativeRevenue: number;
  rollingAvg7d: number;
}

export interface ProductMetric {
  product: string;
  shortName: string;
  unitPrice: number;
  units: number;
  revenue: number;
  revenueShare: number;
  unitsShare: number;
  uniqueOrders: number;
  multiItemCount: number;
  paymentBreakdown: Record<string, { revenue: number; units: number }>;
  dominantPayment: string;
  firstSold: string;
  lastSold: string;
  tier: 'Entry ($58–$79)' | 'Core ($80–$99)' | 'Premium ($115–$175)';
}

export interface PaymentMetric {
  method: string;
  revenue: number;
  units: number;
  uniqueOrders: number;
  revenueShare: number;
  unitsShare: number;
  avgItemValue: number;
  color: string;
}

export interface WeekdayMetric {
  dayIndex: number; // 0 = Mon .. 6 = Sun
  dayName: string;
  shortDay: string;
  revenue: number;
  units: number;
  orders: number;
  avgDailyRevenue: number;
  calendarOccurrences: number;
}

export interface ProductCoOccurrence {
  pairKey: string;
  productA: string;
  productB: string;
  count: number;
  combinedRevenue: number;
  orders: string[];
}

export interface CalendarCell {
  date: string;
  inRange: boolean;
  monthLabel: string;
  dayOfMonth: number;
  weekdayIndex: number; // 0 = Mon .. 6 = Sun
  revenue: number;
  units: number;
  orders: number;
  topProduct: string | null;
}
