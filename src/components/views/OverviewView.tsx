import { ArrowRight } from 'lucide-react';
import type {
  KpiMetrics,
  PaymentMetric,
  ProductMetric,
  SaleRecord,
  StudioLens,
} from '../../types/sales';
import {
  computeTimeSeries,
  formatCurrency,
  formatCurrencyWhole,
  formatPercent,
} from '../../utils/analytics';
import { KpiStrip } from '../KpiStrip';
import { PaymentBreakdownChart } from '../charts/PaymentBreakdownChart';
import { ProductRankingChart } from '../charts/ProductRankingChart';
import { RevenueTimelineChart } from '../charts/RevenueTimelineChart';

interface OverviewViewProps {
  records: SaleRecord[];
  kpis: KpiMetrics;
  productMetrics: ProductMetric[];
  paymentMetrics: PaymentMetric[];
  selectedProduct: string;
  selectedPayment: string;
  onSelectProduct: (product: string) => void;
  onSelectPayment: (method: string) => void;
  onOpenStudioLens: (lens: StudioLens) => void;
}

export function OverviewView({
  records,
  kpis,
  productMetrics,
  paymentMetrics,
  selectedProduct,
  selectedPayment,
  onSelectProduct,
  onSelectPayment,
  onOpenStudioLens,
}: OverviewViewProps) {
  const monthlySeries = computeTimeSeries(records, 'monthly');

  const tierSummary = (
    [
      'Premium ($115–$175)',
      'Core ($80–$99)',
      'Entry ($58–$79)',
    ] as ProductMetric['tier'][]
  ).map((tier) => {
    const items = productMetrics.filter((p) => p.tier === tier);
    const revenue = items.reduce((s, p) => s + p.revenue, 0);
    const units = items.reduce((s, p) => s + p.units, 0);
    return {
      tier,
      skus: items.length,
      revenue,
      units,
      share: kpis.totalRevenue > 0 ? revenue / kpis.totalRevenue : 0,
    };
  });

  return (
    <div className="space-y-6">
      <KpiStrip kpis={kpis} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-8">
          <RevenueTimelineChart
            records={records}
            defaultMode="area"
            defaultGranularity="daily"
            height={320}
          />
        </div>
        <div className="xl:col-span-4 flex flex-col [&>section]:flex-1">
          <PaymentBreakdownChart
            metrics={paymentMetrics}
            selectedPayment={selectedPayment}
            onSelectPayment={onSelectPayment}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7">
          <ProductRankingChart
            products={productMetrics}
            selectedProduct={selectedProduct}
            onSelectProduct={onSelectProduct}
            height={370}
          />
        </div>

        <div className="xl:col-span-5 space-y-6">
          {/* Monthly Snapshot */}
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Monthly Summary</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Revenue, order volume, and AOV by calendar month
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenStudioLens('calendar')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
              >
                Calendar
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="text-left font-medium py-2 pr-3">Month</th>
                    <th className="text-right font-medium py-2 px-2">Orders</th>
                    <th className="text-right font-medium py-2 px-2">Units</th>
                    <th className="text-right font-medium py-2 px-2">AOV</th>
                    <th className="text-right font-medium py-2 pl-2">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums font-mono">
                  {monthlySeries.map((m) => (
                    <tr key={m.key} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-sans font-medium text-slate-800">{m.label}</td>
                      <td className="py-2.5 px-2 text-right text-slate-600">{m.orders}</td>
                      <td className="py-2.5 px-2 text-right text-slate-600">{m.units}</td>
                      <td className="py-2.5 px-2 text-right text-slate-600">
                        {formatCurrency(m.avgOrderValue)}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-semibold text-slate-900">
                        {formatCurrency(m.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Price Tier Contribution */}
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Price Tier Breakdown</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Contribution across Entry, Core, and Premium trouser lines
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenStudioLens('scatter')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
              >
                Scatter Plot
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3.5">
              {tierSummary.map((t) => (
                <div key={t.tier}>
                  <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
                    <span className="font-medium text-slate-800">
                      {t.tier}{' '}
                      <span className="text-slate-400 font-normal">· {t.skus} styles</span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-900 font-semibold">
                      {formatCurrencyWhole(t.revenue)}{' '}
                      <span className="text-slate-500 font-normal">({formatPercent(t.share)})</span>
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-sm"
                      style={{ width: `${Math.max(2, t.share * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
