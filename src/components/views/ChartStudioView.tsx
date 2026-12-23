import { Columns2, Square } from 'lucide-react';
import { useState } from 'react';
import type {
  OrderSummary,
  ProductMetric,
  SaleRecord,
  StudioLens,
  WeekdayMetric,
} from '../../types/sales';
import { BasketAnalysisChart } from '../charts/BasketAnalysisChart';
import { CalendarHeatmapChart } from '../charts/CalendarHeatmapChart';
import { PaymentTimeStackChart } from '../charts/PaymentTimeStackChart';
import { PriceVolumeScatterChart } from '../charts/PriceVolumeScatterChart';
import { ProductPaymentHeatmap } from '../charts/ProductPaymentHeatmap';
import { ProductTreemapChart } from '../charts/ProductTreemapChart';
import { RevenueTimelineChart } from '../charts/RevenueTimelineChart';
import { WeekdayCadenceChart } from '../charts/WeekdayCadenceChart';

interface ChartStudioViewProps {
  activeLens: StudioLens;
  onChangeLens: (lens: StudioLens) => void;
  records: SaleRecord[];
  fullOrderMap: Map<string, OrderSummary>;
  productMetrics: ProductMetric[];
  weekdayMetrics: WeekdayMetric[];
  paymentMethods: string[];
  rangeStart: string;
  rangeEnd: string;
  selectedProduct: string;
  selectedPayment: string;
  onSelectProduct: (product: string) => void;
  onSelectHeatmapCell: (product: string, paymentMethod: string) => void;
  onSelectDate: (date: string) => void;
}

const STUDIO_LENSES: Array<{ id: StudioLens; label: string; description: string }> = [
  { id: 'trend', label: 'Trend & Moving Avg', description: 'Daily/weekly revenue, orders, and cumulative curve' },
  { id: 'scatter', label: 'Price vs. Volume', description: 'Bubble matrix comparing unit price, units sold, and revenue' },
  { id: 'treemap', label: 'Revenue Treemap', description: 'Proportional area map across all 12 products' },
  { id: 'weekday', label: 'Weekday Cadence', description: 'Bar and radar distribution across Monday–Sunday' },
  { id: 'stacked', label: 'Payment Flow', description: 'Stacked dollar and 100% share evolution over time' },
  { id: 'matrix', label: 'Product × Payment', description: 'Interactive 12×4 heatmap matrix with cross-filtering' },
  { id: 'calendar', label: 'Calendar Heatmap', description: 'Day-by-day activity grid with daily inspector' },
  { id: 'baskets', label: 'Baskets & Pairings', description: 'Multi-item order lift, product pairs, and split payments' },
];

export function ChartStudioView({
  activeLens,
  onChangeLens,
  records,
  fullOrderMap,
  productMetrics,
  weekdayMetrics,
  paymentMethods,
  rangeStart,
  rangeEnd,
  selectedProduct,
  selectedPayment,
  onSelectProduct,
  onSelectHeatmapCell,
  onSelectDate,
}: ChartStudioViewProps) {
  const [compareMode, setCompareMode] = useState(false);
  const [secondaryLens, setSecondaryLens] = useState<StudioLens>('treemap');

  const renderLens = (lens: StudioLens) => {
    switch (lens) {
      case 'trend':
        return (
          <RevenueTimelineChart
            records={records}
            defaultMode="rolling"
            defaultGranularity="daily"
            height={380}
            title="Trend, Rolling Average & Cumulative Trajectory"
            subtitle="Switch freely between Area, Bars & Orders, 7-Day Rolling Average, and Cumulative Growth"
          />
        );
      case 'scatter':
        return (
          <PriceVolumeScatterChart
            products={productMetrics}
            selectedProduct={selectedProduct}
            onSelectProduct={onSelectProduct}
          />
        );
      case 'treemap':
        return (
          <ProductTreemapChart
            products={productMetrics}
            selectedProduct={selectedProduct}
            onSelectProduct={onSelectProduct}
          />
        );
      case 'weekday':
        return <WeekdayCadenceChart weekdays={weekdayMetrics} />;
      case 'stacked':
        return <PaymentTimeStackChart records={records} paymentMethods={paymentMethods} />;
      case 'matrix':
        return (
          <ProductPaymentHeatmap
            products={productMetrics}
            paymentMethods={paymentMethods}
            selectedProduct={selectedProduct}
            selectedPayment={selectedPayment}
            onSelectCell={onSelectHeatmapCell}
          />
        );
      case 'calendar':
        return (
          <CalendarHeatmapChart
            records={records}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            onSelectDate={onSelectDate}
          />
        );
      case 'baskets':
        return (
          <BasketAnalysisChart
            records={records}
            fullOrderMap={fullOrderMap}
            onSelectProduct={onSelectProduct}
          />
        );
    }
  };

  const activeMeta = STUDIO_LENSES.find((l) => l.id === activeLens);

  return (
    <div className="space-y-5">
      <section className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Visualization Studio</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeMeta?.description} — switch lenses or compare two visualizations side by side
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80"
              role="group"
              aria-label="Studio layout mode"
            >
              <button
                type="button"
                onClick={() => setCompareMode(false)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  !compareMode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Square className="w-3.5 h-3.5" />
                Single View
              </button>
              <button
                type="button"
                onClick={() => {
                  if (secondaryLens === activeLens) {
                    const alt = STUDIO_LENSES.find((l) => l.id !== activeLens)?.id ?? 'treemap';
                    setSecondaryLens(alt);
                  }
                  setCompareMode(true);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  compareMode
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Compare Two
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Chart lens">
          {STUDIO_LENSES.map((lens) => {
            const active = activeLens === lens.id;
            return (
              <button
                key={lens.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeLens(lens.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {lens.label}
              </button>
            );
          })}
        </div>

        {compareMode && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500">Right panel lens:</span>
            <select
              aria-label="Second comparison chart lens"
              value={secondaryLens}
              onChange={(e) => setSecondaryLens(e.target.value as StudioLens)}
              className="h-8 pl-2.5 pr-7 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 cursor-pointer"
            >
              {STUDIO_LENSES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {compareMode ? (
        <div className="grid grid-cols-1 2xl:grid-cols-2 gap-6 items-start">
          <div>{renderLens(activeLens)}</div>
          <div>{renderLens(secondaryLens)}</div>
        </div>
      ) : (
        <div>{renderLens(activeLens)}</div>
      )}
    </div>
  );
}
