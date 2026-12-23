import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import type { ProductMetric } from '../../types/sales';
import { formatCurrency, formatCurrencyWhole, formatPercent } from '../../utils/analytics';

interface PriceVolumeScatterChartProps {
  products: ProductMetric[];
  selectedProduct: string;
  onSelectProduct: (product: string) => void;
}

const TIER_COLORS: Record<ProductMetric['tier'], string> = {
  'Entry ($58–$79)': '#0D9488',
  'Core ($80–$99)': '#2563EB',
  'Premium ($115–$175)': '#6366F1',
};

interface ScatterTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ProductMetric }>;
}

function ScatterTooltip({ active, payload }: ScatterTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3.5 py-2.5 text-xs min-w-[210px]">
      <div className="font-semibold text-slate-900">{p.product}</div>
      <div className="text-[11px] text-slate-500 mb-2">{p.tier}</div>
      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Unit price</span>
          <span className="font-mono font-medium text-slate-900">{formatCurrency(p.unitPrice)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Units sold</span>
          <span className="font-mono font-medium text-slate-900">{p.units}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Total revenue</span>
          <span className="font-mono font-semibold text-blue-700">{formatCurrency(p.revenue)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Share of sales</span>
          <span className="font-mono text-slate-700">{formatPercent(p.revenueShare)}</span>
        </div>
      </div>
    </div>
  );
}

export function PriceVolumeScatterChart({
  products,
  selectedProduct,
  onSelectProduct,
}: PriceVolumeScatterChartProps) {
  const avgPrice =
    products.length > 0
      ? products.reduce((s, p) => s + p.unitPrice, 0) / products.length
      : 0;
  const avgUnits =
    products.length > 0 ? products.reduce((s, p) => s + p.units, 0) / products.length : 0;

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Price vs. Volume Matrix (Bubble Size = Revenue)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Dashed guides mark catalog average price ({formatCurrency(avgPrice)}) and average volume (
            {avgUnits.toFixed(1)} units). Click any bubble to filter.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          {(Object.entries(TIER_COLORS) as Array<[ProductMetric['tier'], string]>).map(
            ([tier, color]) => (
              <span key={tier} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: color }} />
                {tier}
              </span>
            )
          )}
        </div>
      </div>

      {products.length === 0 ? (
        <div className="h-[360px] flex items-center justify-center text-sm text-slate-500">
          No product data available for the current filters.
        </div>
      ) : (
        <div className="h-[380px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 16, right: 24, bottom: 20, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                type="number"
                dataKey="unitPrice"
                name="Unit Price"
                domain={['dataMin - 12', 'dataMax + 15']}
                tickFormatter={(v: number) => formatCurrencyWhole(v)}
                tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
                label={{
                  value: 'Unit Price (USD)',
                  position: 'insideBottom',
                  offset: -12,
                  fill: '#64748B',
                  fontSize: 11,
                }}
              />
              <YAxis
                type="number"
                dataKey="units"
                name="Units Sold"
                allowDecimals={false}
                domain={['dataMin - 1', 'dataMax + 2']}
                tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
                label={{
                  value: 'Units Sold',
                  angle: -90,
                  position: 'insideLeft',
                  fill: '#64748B',
                  fontSize: 11,
                }}
              />
              <ZAxis type="number" dataKey="revenue" range={[120, 900]} name="Revenue" />
              <ReferenceLine
                x={avgPrice}
                stroke="#94A3B8"
                strokeDasharray="4 4"
                label={{
                  value: `Avg ${formatCurrencyWhole(avgPrice)}`,
                  position: 'top',
                  fill: '#64748B',
                  fontSize: 10,
                }}
              />
              <ReferenceLine
                y={avgUnits}
                stroke="#94A3B8"
                strokeDasharray="4 4"
                label={{
                  value: `Avg ${avgUnits.toFixed(1)}`,
                  position: 'right',
                  fill: '#64748B',
                  fontSize: 10,
                }}
              />
              <Tooltip content={<ScatterTooltip />} cursor={{ strokeDasharray: '3 3' }} />
              <Scatter
                data={products}
                onClick={(entry) => {
                  const clickedProduct = (entry?.payload as ProductMetric | undefined)?.product;
                  if (clickedProduct) {
                    onSelectProduct(selectedProduct === clickedProduct ? 'ALL' : clickedProduct);
                  }
                }}
              >
                {products.map((p) => {
                  const isSelected = selectedProduct === p.product;
                  const isDimmed = selectedProduct !== 'ALL' && !isSelected;
                  return (
                    <Cell
                      key={p.product}
                      fill={TIER_COLORS[p.tier]}
                      fillOpacity={isDimmed ? 0.25 : 0.82}
                      stroke={isSelected ? '#0F172A' : '#FFFFFF'}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                      className="cursor-pointer"
                    />
                  );
                })}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
