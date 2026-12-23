import type { KpiMetrics } from '../types/sales';
import { formatCurrency, formatDateShort, formatPercent, shortenProductName } from '../utils/analytics';

interface KpiStripProps {
  kpis: KpiMetrics;
}

export function KpiStrip({ kpis }: KpiStripProps) {
  const items = [
    {
      label: 'Total Revenue',
      value: formatCurrency(kpis.totalRevenue),
      detail: `${formatCurrency(kpis.dailyRunRate)} / day across ${kpis.totalSpanDays}d`,
    },
    {
      label: 'Unique Orders',
      value: kpis.uniqueOrders.toLocaleString('en-US'),
      detail: `${kpis.unitsSold} items sold · ${(
        kpis.uniqueOrders > 0 ? kpis.unitsSold / kpis.uniqueOrders : 0
      ).toFixed(2)} items/order`,
    },
    {
      label: 'Avg Order Value',
      value: formatCurrency(kpis.averageOrderValue),
      detail: `Avg item price ${formatCurrency(kpis.averageItemPrice)}`,
    },
    {
      label: 'Multi-Item Rate',
      value: formatPercent(kpis.multiItemRate),
      detail: `${kpis.multiItemOrders} multi-item · ${kpis.splitPaymentOrders} split-pay`,
    },
    {
      label: 'Peak Sales Day',
      value: kpis.peakDay ? formatCurrency(kpis.peakDay.revenue) : '—',
      detail: kpis.peakDay
        ? `${formatDateShort(kpis.peakDay.date)} · ${kpis.peakDay.units} items`
        : 'No matching days',
      secondary: kpis.topProduct ? `Lead: ${shortenProductName(kpis.topProduct.product)}` : undefined,
    },
  ];

  return (
    <section
      aria-label="Key sales performance metrics"
      className="bg-sky-200 border border-sky-300 rounded-xl shadow-sm grid grid-cols-2 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-sky-300"
    >
      {items.map((item, idx) => (
        <div
          key={item.label}
          className={`px-5 py-4 flex flex-col justify-between ${
            idx === 4 ? 'col-span-2 lg:col-span-1' : ''
          }`}
        >
          <div className="text-xs font-medium text-slate-700">{item.label}</div>
          <div className="text-2xl font-mono font-semibold text-slate-900 tracking-tight tabular-nums mt-1.5">
            {item.value}
          </div>
          <div className="text-xs text-slate-600 mt-1.5 tabular-nums truncate" title={item.detail}>
            {item.detail}
          </div>
        </div>
      ))}
    </section>
  );
}
