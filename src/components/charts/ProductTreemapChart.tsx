import { ResponsiveContainer, Tooltip, Treemap } from 'recharts';
import type { ProductMetric } from '../../types/sales';
import { formatCurrency, formatCurrencyWhole, formatPercent } from '../../utils/analytics';

interface ProductTreemapChartProps {
  products: ProductMetric[];
  selectedProduct: string;
  onSelectProduct: (product: string) => void;
}

const TIER_FILLS: Record<ProductMetric['tier'], string> = {
  'Premium ($115–$175)': '#1E40AF',
  'Core ($80–$99)': '#2563EB',
  'Entry ($58–$79)': '#0D9488',
};

interface CustomCellProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  product?: string;
  shortName?: string;
  revenue?: number;
  revenueShare?: number;
  units?: number;
  tier?: ProductMetric['tier'];
  selectedProduct: string;
  onSelectProduct: (product: string) => void;
}

function TreemapTile(props: CustomCellProps) {
  const {
    x = 0,
    y = 0,
    width = 0,
    height = 0,
    product,
    shortName,
    revenue = 0,
    revenueShare = 0,
    units = 0,
    tier,
    selectedProduct,
    onSelectProduct,
  } = props;

  if (!product || width < 4 || height < 4) return null;

  const isSelected = selectedProduct === product;
  const isDimmed = selectedProduct !== 'ALL' && !isSelected;
  const fill = tier ? TIER_FILLS[tier] : '#2563EB';
  const showTitle = width >= 92 && height >= 46;
  const showSub = width >= 92 && height >= 68;

  return (
    <g
      onClick={() => onSelectProduct(selectedProduct === product ? 'ALL' : product)}
      className="cursor-pointer"
    >
      <rect
        x={x + 1.5}
        y={y + 1.5}
        width={Math.max(0, width - 3)}
        height={Math.max(0, height - 3)}
        rx={6}
        ry={6}
        fill={fill}
        fillOpacity={isDimmed ? 0.3 : 0.92}
        stroke={isSelected ? '#0F172A' : '#FFFFFF'}
        strokeWidth={isSelected ? 2.5 : 1.5}
      />
      {showTitle && (
        <text
          x={x + 11}
          y={y + 24}
          fill="#FFFFFF"
          fontSize={12}
          fontWeight={600}
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          {shortName && shortName.length > Math.floor(width / 7.5)
            ? `${shortName.slice(0, Math.max(6, Math.floor(width / 7.5) - 1))}…`
            : shortName}
        </text>
      )}
      {showTitle && (
        <text
          x={x + 11}
          y={y + 42}
          fill="#E2E8F0"
          fontSize={12}
          fontWeight={500}
          fontFamily="IBM Plex Mono, monospace"
        >
          {formatCurrencyWhole(revenue)}
        </text>
      )}
      {showSub && (
        <text
          x={x + 11}
          y={y + 58}
          fill="#CBD5E1"
          fontSize={10.5}
          fontFamily="IBM Plex Mono, monospace"
        >
          {formatPercent(revenueShare)} · {units}u
        </text>
      )}
    </g>
  );
}

interface TreemapTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ProductMetric }>;
}

function TreemapTooltip({ active, payload }: TreemapTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const p = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3.5 py-2.5 text-xs min-w-[200px]">
      <div className="font-semibold text-slate-900">{p.product}</div>
      <div className="text-[11px] text-slate-500 mb-1.5">{p.tier}</div>
      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Revenue</span>
          <span className="font-mono font-semibold text-slate-900">{formatCurrency(p.revenue)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Share</span>
          <span className="font-mono text-slate-700">{formatPercent(p.revenueShare)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Units · Price</span>
          <span className="font-mono text-slate-700">
            {p.units} × {formatCurrency(p.unitPrice)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ProductTreemapChart({
  products,
  selectedProduct,
  onSelectProduct,
}: ProductTreemapChartProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Proportional Revenue Treemap</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Tile area represents share of total revenue; color indicates price tier. Click a tile to
            filter.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          {(Object.entries(TIER_FILLS) as Array<[ProductMetric['tier'], string]>).map(
            ([tier, color]) => (
              <span key={tier} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-2.5 h-2.5 rounded-xs inline-block" style={{ backgroundColor: color }} />
                {tier}
              </span>
            )
          )}
        </div>
      </div>

      {products.length === 0 ? (
        <div className="h-[360px] flex items-center justify-center text-sm text-slate-500">
          No products available for the selected filters.
        </div>
      ) : (
        <div className="h-[380px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <Treemap
              data={products.map((p) => ({ ...p, name: p.shortName, size: p.revenue }))}
              dataKey="size"
              aspectRatio={4 / 3}
              stroke="#FFFFFF"
              isAnimationActive={false}
              content={
                <TreemapTile
                  selectedProduct={selectedProduct}
                  onSelectProduct={onSelectProduct}
                />
              }
            >
              <Tooltip content={<TreemapTooltip />} />
            </Treemap>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
