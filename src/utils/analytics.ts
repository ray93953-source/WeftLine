import type {
  CalendarCell,
  DashboardFilters,
  KpiMetrics,
  OrderSummary,
  PaymentMetric,
  ProductCoOccurrence,
  ProductMetric,
  SaleRecord,
  TimeGranularity,
  TimeSeriesPoint,
  WeekdayMetric,
} from '../types/sales';

export const PAYMENT_METHODS_ORDER = ['Credit Card', 'Debit Card', 'eWallet', 'Cash'] as const;

export const PAYMENT_COLORS: Record<string, string> = {
  'Credit Card': '#2563EB', // Cobalt
  'Debit Card': '#0D9488',  // Teal
  eWallet: '#6366F1',       // Indigo
  Cash: '#D97706',          // Amber
};

export const FALLBACK_COLORS = [
  '#2563EB',
  '#0D9488',
  '#6366F1',
  '#D97706',
  '#0284C7',
  '#059669',
  '#4F46E5',
  '#B45309',
  '#3B82F6',
  '#14B8A6',
  '#7C3AED',
  '#475569',
];

export function getPaymentColor(method: string, index = 0): string {
  return PAYMENT_COLORS[method] ?? FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

export function parseUtcDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1));
}

export function toIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addUtcDays(dateStr: string, days: number): string {
  const dt = parseUtcDate(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return toIsoDate(dt);
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function getMondayBasedWeekday(dateStr: string): number {
  const utcDay = parseUtcDate(dateStr).getUTCDay(); // 0=Sun..6=Sat
  return utcDay === 0 ? 6 : utcDay - 1; // 0=Mon..6=Sun
}

export function getWeekStartMonday(dateStr: string): string {
  const offset = getMondayBasedWeekday(dateStr);
  return addUtcDays(dateStr, -offset);
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return '';
  const dt = parseUtcDate(dateStr);
  return `${MONTH_SHORT[dt.getUTCMonth()]} ${dt.getUTCDate()}`;
}

export function formatDateFull(dateStr: string): string {
  if (!dateStr) return '';
  const dt = parseUtcDate(dateStr);
  return `${MONTH_SHORT[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
}

export function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTH_LONG[(m || 1) - 1]} ${y}`;
}

export function formatMonthShort(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTH_SHORT[(m || 1) - 1]} '${String(y).slice(-2)}`;
}

export function formatCurrency(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatCurrencyWhole(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

export function shortenProductName(name: string): string {
  return name
    .replace('Flannel-Lined Canvas Work Pants', 'Canvas Work Pants')
    .replace('Technical Performance Joggers', 'Performance Joggers')
    .replace('Double-Pleated Khaki Trousers', 'Khaki Trousers')
    .replace('Relaxed Fit Corduroy Trousers', 'Corduroy Trousers')
    .replace('Tailored Wool Dress Trousers', 'Wool Dress Trousers')
    .replace('Premium Tailored Trousers', 'Premium Tailored')
    .replace('Multi-Pocket Cargo Shorts', 'Cargo Shorts')
    .replace('Drawstring Linen Trousers', 'Linen Trousers')
    .replace('Striped Seersucker Trousers', 'Seersucker Trousers')
    .replace('Classic Denim Overalls', 'Denim Overalls')
    .replace('Slim-Fit Denim Jeans', 'Slim-Fit Jeans')
    .replace('Classic Fit Chinos', 'Classic Chinos');
}

export function getPriceTier(price: number): ProductMetric['tier'] {
  if (price < 80) return 'Entry ($58–$79)';
  if (price < 110) return 'Core ($80–$99)';
  return 'Premium ($115–$175)';
}

export function buildOrderMap(records: SaleRecord[]): Map<string, OrderSummary> {
  const map = new Map<string, OrderSummary>();
  for (const r of records) {
    const existing = map.get(r.orderNumber);
    if (!existing) {
      map.set(r.orderNumber, {
        orderNumber: r.orderNumber,
        date: r.date,
        items: [r],
        itemCount: 1,
        totalRevenue: r.price,
        paymentMethods: [r.paymentMethod],
        isSplitPayment: false,
        isMultiItem: false,
      });
    } else {
      existing.items.push(r);
      existing.itemCount += 1;
      existing.totalRevenue = Math.round((existing.totalRevenue + r.price) * 100) / 100;
      if (!existing.paymentMethods.includes(r.paymentMethod)) {
        existing.paymentMethods.push(r.paymentMethod);
      }
      existing.isMultiItem = existing.itemCount > 1;
      existing.isSplitPayment = existing.paymentMethods.length > 1;
    }
  }
  return map;
}

export function getDatasetBounds(records: SaleRecord[]): {
  minDate: string;
  maxDate: string;
  products: string[];
  paymentMethods: string[];
  months: string[];
} {
  if (records.length === 0) {
    return { minDate: '', maxDate: '', products: [], paymentMethods: [], months: [] };
  }
  let minDate = records[0].date;
  let maxDate = records[0].date;
  const productSet = new Set<string>();
  const paymentSet = new Set<string>();
  const monthSet = new Set<string>();

  for (const r of records) {
    if (r.date < minDate) minDate = r.date;
    if (r.date > maxDate) maxDate = r.date;
    productSet.add(r.product);
    paymentSet.add(r.paymentMethod);
    monthSet.add(r.date.slice(0, 7));
  }

  const orderedPayments = Array.from(paymentSet).sort((a, b) => {
    const ia = PAYMENT_METHODS_ORDER.indexOf(a as (typeof PAYMENT_METHODS_ORDER)[number]);
    const ib = PAYMENT_METHODS_ORDER.indexOf(b as (typeof PAYMENT_METHODS_ORDER)[number]);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  return {
    minDate,
    maxDate,
    products: Array.from(productSet).sort((a, b) => a.localeCompare(b)),
    paymentMethods: orderedPayments,
    months: Array.from(monthSet).sort(),
  };
}

export function filterRecords(
  records: SaleRecord[],
  fullOrderMap: Map<string, OrderSummary>,
  filters: DashboardFilters
): SaleRecord[] {
  const q = filters.searchQuery.trim().toLowerCase();

  return records.filter((r) => {
    if (filters.startDate && r.date < filters.startDate) return false;
    if (filters.endDate && r.date > filters.endDate) return false;
    if (filters.paymentMethod !== 'ALL' && r.paymentMethod !== filters.paymentMethod) return false;
    if (filters.product !== 'ALL' && r.product !== filters.product) return false;

    if (filters.orderType !== 'all') {
      const order = fullOrderMap.get(r.orderNumber);
      const isMulti = order ? order.isMultiItem : false;
      if (filters.orderType === 'multi' && !isMulti) return false;
      if (filters.orderType === 'single' && isMulti) return false;
    }

    if (q) {
      const haystack = `${r.orderNumber} ${r.product} ${r.paymentMethod} ${r.date} $${r.price.toFixed(2)}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

export function computeKpis(
  filteredRecords: SaleRecord[],
  fullOrderMap: Map<string, OrderSummary>
): KpiMetrics {
  const totalRevenue = filteredRecords.reduce((sum, r) => sum + r.price, 0);
  const unitsSold = filteredRecords.length;
  const filteredOrderMap = buildOrderMap(filteredRecords);
  const uniqueOrders = filteredOrderMap.size;

  let multiItemOrders = 0;
  let splitPaymentOrders = 0;

  for (const orderNo of filteredOrderMap.keys()) {
    const fullOrder = fullOrderMap.get(orderNo);
    if (fullOrder?.isMultiItem) multiItemOrders += 1;
    if (fullOrder?.isSplitPayment) splitPaymentOrders += 1;
  }

  const byDay = new Map<string, { revenue: number; units: number }>();
  const byProduct = new Map<string, { revenue: number; units: number }>();

  let minDate = '';
  let maxDate = '';

  for (const r of filteredRecords) {
    if (!minDate || r.date < minDate) minDate = r.date;
    if (!maxDate || r.date > maxDate) maxDate = r.date;

    const d = byDay.get(r.date) ?? { revenue: 0, units: 0 };
    d.revenue += r.price;
    d.units += 1;
    byDay.set(r.date, d);

    const p = byProduct.get(r.product) ?? { revenue: 0, units: 0 };
    p.revenue += r.price;
    p.units += 1;
    byProduct.set(r.product, p);
  }

  let peakDay: KpiMetrics['peakDay'] = null;
  for (const [date, stats] of byDay.entries()) {
    if (!peakDay || stats.revenue > peakDay.revenue) {
      peakDay = { date, revenue: stats.revenue, units: stats.units };
    }
  }

  let topProduct: KpiMetrics['topProduct'] = null;
  for (const [product, stats] of byProduct.entries()) {
    if (!topProduct || stats.revenue > topProduct.revenue) {
      topProduct = { product, revenue: stats.revenue, units: stats.units };
    }
  }

  let totalSpanDays = 0;
  if (minDate && maxDate) {
    const diffMs = parseUtcDate(maxDate).getTime() - parseUtcDate(minDate).getTime();
    totalSpanDays = Math.max(1, Math.round(diffMs / 86_400_000) + 1);
  }

  return {
    totalRevenue,
    uniqueOrders,
    unitsSold,
    averageOrderValue: uniqueOrders > 0 ? totalRevenue / uniqueOrders : 0,
    averageItemPrice: unitsSold > 0 ? totalRevenue / unitsSold : 0,
    multiItemOrders,
    multiItemRate: uniqueOrders > 0 ? multiItemOrders / uniqueOrders : 0,
    splitPaymentOrders,
    peakDay,
    topProduct,
    activeDays: byDay.size,
    totalSpanDays,
    dailyRunRate: totalSpanDays > 0 ? totalRevenue / totalSpanDays : 0,
  };
}

export function computeTimeSeries(
  filteredRecords: SaleRecord[],
  granularity: TimeGranularity
): TimeSeriesPoint[] {
  if (filteredRecords.length === 0) return [];

  if (granularity === 'daily') {
    let minDate = filteredRecords[0].date;
    let maxDate = filteredRecords[0].date;
    const dayBuckets = new Map<string, { revenue: number; units: number; orders: Set<string> }>();

    for (const r of filteredRecords) {
      if (r.date < minDate) minDate = r.date;
      if (r.date > maxDate) maxDate = r.date;
      const b = dayBuckets.get(r.date) ?? { revenue: 0, units: 0, orders: new Set<string>() };
      b.revenue += r.price;
      b.units += 1;
      b.orders.add(r.orderNumber);
      dayBuckets.set(r.date, b);
    }

    const points: TimeSeriesPoint[] = [];
    let cursor = minDate;
    let cumulative = 0;

    while (cursor <= maxDate) {
      const b = dayBuckets.get(cursor);
      const rev = b ? b.revenue : 0;
      const units = b ? b.units : 0;
      const orders = b ? b.orders.size : 0;
      cumulative += rev;

      points.push({
        key: cursor,
        label: formatDateFull(cursor),
        shortLabel: formatDateShort(cursor),
        dateRange: formatDateFull(cursor),
        revenue: rev,
        units,
        orders,
        avgOrderValue: orders > 0 ? rev / orders : 0,
        cumulativeRevenue: cumulative,
        rollingAvg7d: 0,
      });

      cursor = addUtcDays(cursor, 1);
    }

    // 7-day trailing moving average
    for (let i = 0; i < points.length; i++) {
      const start = Math.max(0, i - 6);
      let sum = 0;
      for (let j = start; j <= i; j++) {
        sum += points[j].revenue;
      }
      points[i].rollingAvg7d = Math.round((sum / (i - start + 1)) * 100) / 100;
    }

    return points;
  }

  if (granularity === 'weekly') {
    const weekBuckets = new Map<string, { revenue: number; units: number; orders: Set<string> }>();
    for (const r of filteredRecords) {
      const wk = getWeekStartMonday(r.date);
      const b = weekBuckets.get(wk) ?? { revenue: 0, units: 0, orders: new Set<string>() };
      b.revenue += r.price;
      b.units += 1;
      b.orders.add(r.orderNumber);
      weekBuckets.set(wk, b);
    }

    const sortedWeeks = Array.from(weekBuckets.keys()).sort();
    let cumulative = 0;
    const points: TimeSeriesPoint[] = sortedWeeks.map((wk) => {
      const b = weekBuckets.get(wk)!;
      const wkEnd = addUtcDays(wk, 6);
      cumulative += b.revenue;
      return {
        key: wk,
        label: `Week of ${formatDateShort(wk)}`,
        shortLabel: formatDateShort(wk),
        dateRange: `${formatDateShort(wk)} – ${formatDateFull(wkEnd)}`,
        revenue: b.revenue,
        units: b.units,
        orders: b.orders.size,
        avgOrderValue: b.orders.size > 0 ? b.revenue / b.orders.size : 0,
        cumulativeRevenue: cumulative,
        rollingAvg7d: Math.round((b.revenue / 7) * 100) / 100,
      };
    });
    return points;
  }

  // Monthly
  const monthBuckets = new Map<string, { revenue: number; units: number; orders: Set<string> }>();
  for (const r of filteredRecords) {
    const ym = r.date.slice(0, 7);
    const b = monthBuckets.get(ym) ?? { revenue: 0, units: 0, orders: new Set<string>() };
    b.revenue += r.price;
    b.units += 1;
    b.orders.add(r.orderNumber);
    monthBuckets.set(ym, b);
  }

  const sortedMonths = Array.from(monthBuckets.keys()).sort();
  let cumulative = 0;
  return sortedMonths.map((ym) => {
    const b = monthBuckets.get(ym)!;
    cumulative += b.revenue;
    return {
      key: ym,
      label: formatMonthLabel(ym),
      shortLabel: formatMonthShort(ym),
      dateRange: formatMonthLabel(ym),
      revenue: b.revenue,
      units: b.units,
      orders: b.orders.size,
      avgOrderValue: b.orders.size > 0 ? b.revenue / b.orders.size : 0,
      cumulativeRevenue: cumulative,
      rollingAvg7d: b.revenue,
    };
  });
}

export function computeProductMetrics(
  filteredRecords: SaleRecord[],
  fullOrderMap: Map<string, OrderSummary>
): ProductMetric[] {
  const totalRevenue = filteredRecords.reduce((sum, r) => sum + r.price, 0);
  const totalUnits = filteredRecords.length;

  const map = new Map<
    string,
    {
      units: number;
      revenue: number;
      orders: Set<string>;
      multiItemCount: number;
      paymentBreakdown: Record<string, { revenue: number; units: number }>;
      firstSold: string;
      lastSold: string;
    }
  >();

  for (const r of filteredRecords) {
    let entry = map.get(r.product);
    if (!entry) {
      entry = {
        units: 0,
        revenue: 0,
        orders: new Set<string>(),
        multiItemCount: 0,
        paymentBreakdown: {},
        firstSold: r.date,
        lastSold: r.date,
      };
      map.set(r.product, entry);
    }

    entry.units += 1;
    entry.revenue += r.price;
    entry.orders.add(r.orderNumber);
    if (fullOrderMap.get(r.orderNumber)?.isMultiItem) {
      entry.multiItemCount += 1;
    }
    if (r.date < entry.firstSold) entry.firstSold = r.date;
    if (r.date > entry.lastSold) entry.lastSold = r.date;

    const pm = entry.paymentBreakdown[r.paymentMethod] ?? { revenue: 0, units: 0 };
    pm.revenue += r.price;
    pm.units += 1;
    entry.paymentBreakdown[r.paymentMethod] = pm;
  }

  return Array.from(map.entries())
    .map(([product, entry]) => {
      const unitPrice = entry.units > 0 ? entry.revenue / entry.units : 0;
      let dominantPayment = '';
      let maxPmUnits = -1;
      for (const [pm, stats] of Object.entries(entry.paymentBreakdown)) {
        if (stats.units > maxPmUnits) {
          maxPmUnits = stats.units;
          dominantPayment = pm;
        }
      }

      return {
        product,
        shortName: shortenProductName(product),
        unitPrice,
        units: entry.units,
        revenue: entry.revenue,
        revenueShare: totalRevenue > 0 ? entry.revenue / totalRevenue : 0,
        unitsShare: totalUnits > 0 ? entry.units / totalUnits : 0,
        uniqueOrders: entry.orders.size,
        multiItemCount: entry.multiItemCount,
        paymentBreakdown: entry.paymentBreakdown,
        dominantPayment,
        firstSold: entry.firstSold,
        lastSold: entry.lastSold,
        tier: getPriceTier(unitPrice),
      };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

export function computePaymentMetrics(filteredRecords: SaleRecord[]): PaymentMetric[] {
  const totalRevenue = filteredRecords.reduce((sum, r) => sum + r.price, 0);
  const totalUnits = filteredRecords.length;

  const map = new Map<string, { revenue: number; units: number; orders: Set<string> }>();
  for (const r of filteredRecords) {
    const entry = map.get(r.paymentMethod) ?? { revenue: 0, units: 0, orders: new Set<string>() };
    entry.revenue += r.price;
    entry.units += 1;
    entry.orders.add(r.orderNumber);
    map.set(r.paymentMethod, entry);
  }

  return Array.from(map.entries())
    .map(([method, entry], idx) => ({
      method,
      revenue: entry.revenue,
      units: entry.units,
      uniqueOrders: entry.orders.size,
      revenueShare: totalRevenue > 0 ? entry.revenue / totalRevenue : 0,
      unitsShare: totalUnits > 0 ? entry.units / totalUnits : 0,
      avgItemValue: entry.units > 0 ? entry.revenue / entry.units : 0,
      color: getPaymentColor(method, idx),
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function computeWeekdayMetrics(filteredRecords: SaleRecord[]): WeekdayMetric[] {
  const buckets = WEEKDAY_NAMES.map((dayName, idx) => ({
    dayIndex: idx,
    dayName,
    shortDay: WEEKDAY_SHORT[idx],
    revenue: 0,
    units: 0,
    orders: new Set<string>(),
    distinctDates: new Set<string>(),
  }));

  for (const r of filteredRecords) {
    const idx = getMondayBasedWeekday(r.date);
    const b = buckets[idx];
    b.revenue += r.price;
    b.units += 1;
    b.orders.add(r.orderNumber);
    b.distinctDates.add(r.date);
  }

  return buckets.map((b) => ({
    dayIndex: b.dayIndex,
    dayName: b.dayName,
    shortDay: b.shortDay,
    revenue: b.revenue,
    units: b.units,
    orders: b.orders.size,
    avgDailyRevenue: b.distinctDates.size > 0 ? b.revenue / b.distinctDates.size : 0,
    calendarOccurrences: b.distinctDates.size,
  }));
}

export interface PaymentTimeRow {
  key: string;
  label: string;
  totalRevenue: number;
  [paymentMethod: string]: string | number;
}

export function computePaymentTimeStack(
  filteredRecords: SaleRecord[],
  paymentMethods: string[],
  granularity: 'weekly' | 'monthly',
  normalized = false
): PaymentTimeRow[] {
  const buckets = new Map<string, { label: string; totals: Record<string, number>; totalRevenue: number }>();

  for (const r of filteredRecords) {
    const key = granularity === 'weekly' ? getWeekStartMonday(r.date) : r.date.slice(0, 7);
    const label = granularity === 'weekly' ? formatDateShort(key) : formatMonthShort(key);
    let b = buckets.get(key);
    if (!b) {
      const totals: Record<string, number> = {};
      for (const pm of paymentMethods) totals[pm] = 0;
      b = { label, totals, totalRevenue: 0 };
      buckets.set(key, b);
    }
    b.totals[r.paymentMethod] = (b.totals[r.paymentMethod] ?? 0) + r.price;
    b.totalRevenue += r.price;
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, b]) => {
      const row: PaymentTimeRow = {
        key,
        label: b.label,
        totalRevenue: b.totalRevenue,
      };
      for (const pm of paymentMethods) {
        const val = b.totals[pm] ?? 0;
        row[pm] = normalized
          ? b.totalRevenue > 0
            ? Math.round((val / b.totalRevenue) * 1000) / 10
            : 0
          : Math.round(val * 100) / 100;
      }
      return row;
    });
}

export function computeCalendarWeeks(
  filteredRecords: SaleRecord[],
  rangeStart: string,
  rangeEnd: string
): { weeks: CalendarCell[][]; maxRevenue: number; maxUnits: number } {
  if (!rangeStart || !rangeEnd) {
    return { weeks: [], maxRevenue: 0, maxUnits: 0 };
  }

  const dayMap = new Map<
    string,
    { revenue: number; units: number; orders: Set<string>; products: Map<string, number> }
  >();

  for (const r of filteredRecords) {
    let entry = dayMap.get(r.date);
    if (!entry) {
      entry = { revenue: 0, units: 0, orders: new Set<string>(), products: new Map<string, number>() };
      dayMap.set(r.date, entry);
    }
    entry.revenue += r.price;
    entry.units += 1;
    entry.orders.add(r.orderNumber);
    entry.products.set(r.product, (entry.products.get(r.product) ?? 0) + r.price);
  }

  const gridStart = getWeekStartMonday(rangeStart);
  const endWeekday = getMondayBasedWeekday(rangeEnd);
  const gridEnd = addUtcDays(rangeEnd, 6 - endWeekday);

  const weeks: CalendarCell[][] = [];
  let cursor = gridStart;
  let currentWeek: CalendarCell[] = [];
  let maxRevenue = 0;
  let maxUnits = 0;

  while (cursor <= gridEnd) {
    const dt = parseUtcDate(cursor);
    const inRange = cursor >= rangeStart && cursor <= rangeEnd;
    const stats = dayMap.get(cursor);
    const revenue = stats ? stats.revenue : 0;
    const units = stats ? stats.units : 0;
    const orders = stats ? stats.orders.size : 0;

    if (revenue > maxRevenue) maxRevenue = revenue;
    if (units > maxUnits) maxUnits = units;

    let topProduct: string | null = null;
    if (stats) {
      let bestRev = -1;
      for (const [prod, rev] of stats.products.entries()) {
        if (rev > bestRev) {
          bestRev = rev;
          topProduct = prod;
        }
      }
    }

    currentWeek.push({
      date: cursor,
      inRange,
      monthLabel: MONTH_SHORT[dt.getUTCMonth()],
      dayOfMonth: dt.getUTCDate(),
      weekdayIndex: getMondayBasedWeekday(cursor),
      revenue,
      units,
      orders,
      topProduct,
    });

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }

    cursor = addUtcDays(cursor, 1);
  }

  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  return { weeks, maxRevenue, maxUnits };
}

export function computeBasketAnalysis(
  filteredRecords: SaleRecord[],
  fullOrderMap: Map<string, OrderSummary>
): {
  singleOrders: OrderSummary[];
  multiOrders: OrderSummary[];
  splitPaymentOrders: OrderSummary[];
  samePaymentMultiOrders: OrderSummary[];
  coOccurrences: ProductCoOccurrence[];
  avgSingleValue: number;
  avgMultiValue: number;
} {
  // Identify unique orders represented in filteredRecords, then inspect their full order context
  const orderIds = new Set(filteredRecords.map((r) => r.orderNumber));
  const orders: OrderSummary[] = [];
  for (const id of orderIds) {
    const o = fullOrderMap.get(id);
    if (o) orders.push(o);
  }

  const singleOrders = orders.filter((o) => !o.isMultiItem);
  const multiOrders = orders.filter((o) => o.isMultiItem);
  const splitPaymentOrders = multiOrders.filter((o) => o.isSplitPayment);
  const samePaymentMultiOrders = multiOrders.filter((o) => !o.isSplitPayment);

  const pairMap = new Map<string, ProductCoOccurrence>();

  for (const o of multiOrders) {
    for (let i = 0; i < o.items.length; i++) {
      for (let j = i + 1; j < o.items.length; j++) {
        const [a, b] = [o.items[i].product, o.items[j].product].sort((x, y) => x.localeCompare(y));
        const key = `${a}|||${b}`;
        const existing = pairMap.get(key);
        const pairRev = o.items[i].price + o.items[j].price;
        if (!existing) {
          pairMap.set(key, {
            pairKey: key,
            productA: a,
            productB: b,
            count: 1,
            combinedRevenue: pairRev,
            orders: [o.orderNumber],
          });
        } else {
          existing.count += 1;
          existing.combinedRevenue += pairRev;
          existing.orders.push(o.orderNumber);
        }
      }
    }
  }

  const coOccurrences = Array.from(pairMap.values()).sort(
    (a, b) => b.count - a.count || b.combinedRevenue - a.combinedRevenue
  );

  const avgSingleValue =
    singleOrders.length > 0
      ? singleOrders.reduce((s, o) => s + o.totalRevenue, 0) / singleOrders.length
      : 0;
  const avgMultiValue =
    multiOrders.length > 0
      ? multiOrders.reduce((s, o) => s + o.totalRevenue, 0) / multiOrders.length
      : 0;

  return {
    singleOrders,
    multiOrders,
    splitPaymentOrders,
    samePaymentMultiOrders,
    coOccurrences,
    avgSingleValue,
    avgMultiValue,
  };
}
