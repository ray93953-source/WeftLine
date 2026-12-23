import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ProductMetric } from '../../types/sales';
import { formatCurrency, formatCurrencyWhole, formatPercent } from '../../utils/analytics';

interface ProductRankingChartProps {
  products: ProductMetric[];
  selectedProduct: string;
  onSelectProduct: (product: string) => void;
  height?: number;
}

type MetricKey = 'revenue' | 'units' | 'unitPrice';

interface ProductTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ProductMetric }>;
}

function ProductTooltip({ active, payload }: ProductTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3.5 py-2.5 text-xs min-w-[210px]">
      <div className="font-semibold text-slate-900 mb-1.5">{p.product}</div>
      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Total revenue</span>
          <span className="font-mono font-semibold text-slate-900">{formatCurrency(p.revenue)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Revenue share</span>
          <span className="font-mono text-slate-700">{formatPercent(p.revenueShare)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Units sold</span>
          <span className="font-mono text-slate-700">{p.units}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Unit price</span>
          <span className="font-mono text-slate-700">{formatCurrency(p.unitPrice)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Top payment</span>
          <span className="text-slate-700">{p.dominantPayment}</span>
        </div>
      </div>
    </div>
  );
}

export function ProductRankingChart({
  products,
  selectedProduct,
  onSelectProduct,
  height = 380,
}: ProductRankingChartProps) {
  const [metric, setMetric] = useState<MetricKey>('revenue');

  const sorted = useMemo(() => {
    return [...products].sort((a, b) => b[metric] - a[metric]);
  }, [products, metric]);

  const handleBarClick = (productName: string) => {
    onSelectProduct(selectedProduct === productName ? 'ALL' : productName);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Product Performance Ranking</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any product bar to cross-filter all charts
          </p>
        </div>
        <div
          className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80 self-start sm:self-auto"
          role="group"
          aria-label="Ranking metric"
        >
          {(
            [
              { id: 'revenue', label: 'Revenue' },
              { id: 'units', label: 'Units' },
              { id: 'unitPrice', label: 'Unit Price' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMetric(opt.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                metric === opt.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-slate-500" style={{ height }}>
          No products match the active filter selection.
        </div>
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={sorted}
              layout="vertical"
              margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(v: number) =>
                  metric === 'units' ? String(v) : formatCurrencyWhole(v)
                }
                tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
              />
              <YAxis
                type="category"
                dataKey="shortName"
                width={142}
                tick={{ fill: '#334155', fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<ProductTooltip />} cursor={{ fill: '#F1F5F9' }} />
              <Bar
                dataKey={metric}
                radius={[0, 4, 4, 0]}
                barSize={20}
                onClick={(entry) => {
                  const clickedProduct = (entry?.payload as ProductMetric | undefined)?.product;
                  if (clickedProduct) handleBarClick(clickedProduct);
                }}
              >
                {sorted.map((entry, idx) => {
                  const isSelected = selectedProduct === entry.product;
                  const isDimmed = selectedProduct !== 'ALL' && !isSelected;
                  const baseColor =
                    metric === 'revenue'
                      ? idx < 3
                        ? '#2563EB'
                        : '#64748B'
                      : metric === 'units'
                      ? idx < 3
                        ? '#0D9488'
                        : '#64748B'
                      : idx < 3
                      ? '#6366F1'
                      : '#64748B';
                  return (
                    <Cell
                      key={entry.product}
                      fill={isSelected ? '#1D4ED8' : baseColor}
                      fillOpacity={isDimmed ? 0.28 : 0.9}
                      className="cursor-pointer"
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
