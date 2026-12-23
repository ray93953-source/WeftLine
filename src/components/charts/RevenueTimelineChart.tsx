import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SaleRecord, TimeGranularity, TimeSeriesPoint } from '../../types/sales';
import { computeTimeSeries, formatCurrency, formatCurrencyWhole } from '../../utils/analytics';

export type TimelineMode = 'area' | 'composed' | 'rolling' | 'cumulative';

interface RevenueTimelineChartProps {
  records: SaleRecord[];
  defaultMode?: TimelineMode;
  defaultGranularity?: TimeGranularity;
  height?: number;
  title?: string;
  subtitle?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: TimeSeriesPoint }>;
  mode: TimelineMode;
}

function TimelineTooltip({ active, payload, mode }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;

  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3.5 py-2.5 text-xs min-w-[200px]">
      <div className="font-semibold text-slate-900 mb-1.5">{pt.dateRange}</div>
      <div className="space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Revenue</span>
          <span className="font-mono font-semibold text-slate-900">{formatCurrency(pt.revenue)}</span>
        </div>
        {mode === 'rolling' && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">7-day average</span>
            <span className="font-mono font-medium text-teal-700">{formatCurrency(pt.rollingAvg7d)}</span>
          </div>
        )}
        {mode === 'cumulative' && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-500">Cumulative</span>
            <span className="font-mono font-semibold text-blue-700">
              {formatCurrency(pt.cumulativeRevenue)}
            </span>
          </div>
        )}
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Orders · Units</span>
          <span className="font-mono text-slate-700">
            {pt.orders} · {pt.units}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500">Avg order value</span>
          <span className="font-mono text-slate-700">
            {pt.orders > 0 ? formatCurrency(pt.avgOrderValue) : '—'}
          </span>
        </div>
      </div>
    </div>
  );
}

const MODE_OPTIONS: Array<{ id: TimelineMode; label: string }> = [
  { id: 'area', label: 'Area' },
  { id: 'composed', label: 'Bars & Orders' },
  { id: 'rolling', label: '7d Average' },
  { id: 'cumulative', label: 'Cumulative' },
];

const GRANULARITY_OPTIONS: Array<{ id: TimeGranularity; label: string }> = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

export function RevenueTimelineChart({
  records,
  defaultMode = 'area',
  defaultGranularity = 'daily',
  height = 320,
  title = 'Revenue Trajectory',
  subtitle = 'Compare daily cadence, weekly totals, rolling averages, and cumulative sales',
}: RevenueTimelineChartProps) {
  const [mode, setMode] = useState<TimelineMode>(defaultMode);
  const [granularity, setGranularity] = useState<TimeGranularity>(defaultGranularity);

  const effectiveGranularity: TimeGranularity = mode === 'rolling' ? 'daily' : granularity;

  const series = useMemo(
    () => computeTimeSeries(records, effectiveGranularity),
    [records, effectiveGranularity]
  );

  const tickInterval = useMemo(() => {
    if (series.length <= 10) return 0;
    if (series.length <= 25) return 2;
    return Math.ceil(series.length / 9);
  }, [series.length]);

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80"
            role="group"
            aria-label="Chart display mode"
          >
            {MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {mode !== 'rolling' && (
            <div
              className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80"
              role="group"
              aria-label="Time granularity"
            >
              {GRANULARITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setGranularity(opt.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    granularity === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {series.length === 0 ? (
        <div className="flex items-center justify-center text-sm text-slate-500" style={{ height }}>
          No timeline data for the current filter selection.
        </div>
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer width="100%" height="100%">
            {mode === 'area' ? (
              <AreaChart data={series} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="revAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  interval={tickInterval}
                />
                <YAxis
                  tickFormatter={(v: number) => formatCurrencyWhole(v)}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={62}
                />
                <Tooltip content={<TimelineTooltip mode={mode} />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fill="url(#revAreaFill)"
                  activeDot={{ r: 4, fill: '#2563EB', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            ) : mode === 'cumulative' ? (
              <AreaChart data={series} margin={{ top: 8, right: 12, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="cumAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  interval={tickInterval}
                />
                <YAxis
                  tickFormatter={(v: number) => formatCurrencyWhole(v)}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={68}
                />
                <Tooltip content={<TimelineTooltip mode={mode} />} />
                <Area
                  type="monotone"
                  dataKey="cumulativeRevenue"
                  stroke="#0D9488"
                  strokeWidth={2.25}
                  fill="url(#cumAreaFill)"
                  activeDot={{ r: 4, fill: '#0D9488', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            ) : mode === 'rolling' ? (
              <ComposedChart data={series} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  interval={tickInterval}
                />
                <YAxis
                  tickFormatter={(v: number) => formatCurrencyWhole(v)}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={62}
                />
                <Tooltip content={<TimelineTooltip mode={mode} />} />
                <Bar dataKey="revenue" fill="#CBD5E1" radius={[3, 3, 0, 0]} maxBarSize={18} />
                <Line
                  type="monotone"
                  dataKey="rollingAvg7d"
                  stroke="#0D9488"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, fill: '#0D9488', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </ComposedChart>
            ) : (
              <ComposedChart data={series} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortLabel"
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                  interval={tickInterval}
                />
                <YAxis
                  yAxisId="left"
                  tickFormatter={(v: number) => formatCurrencyWhole(v)}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={62}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  allowDecimals={false}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                />
                <Tooltip content={<TimelineTooltip mode={mode} />} />
                <Bar
                  yAxisId="left"
                  dataKey="revenue"
                  fill="#2563EB"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={28}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="orders"
                  stroke="#D97706"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#D97706' }}
                  activeDot={{ r: 4, fill: '#D97706', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </ComposedChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
        <div className="flex items-center gap-4">
          {mode === 'composed' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" />
                Revenue (left axis)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-amber-600 inline-block" />
                Unique Orders (right axis)
              </span>
            </>
          ) : mode === 'rolling' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 inline-block" />
                Daily Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-teal-600 inline-block" />
                7-Day Trailing Moving Average
              </span>
            </>
          ) : mode === 'cumulative' ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-teal-600 inline-block" />
              Running Cumulative Revenue
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 bg-blue-600 inline-block" />
              {effectiveGranularity === 'daily'
                ? 'Daily Sales Revenue'
                : effectiveGranularity === 'weekly'
                ? 'Weekly Sales Revenue (Mon–Sun)'
                : 'Monthly Sales Revenue'}
            </span>
          )}
        </div>
        <span className="font-mono tabular-nums text-slate-400">
          {series.length} {effectiveGranularity === 'daily' ? 'days' : effectiveGranularity === 'weekly' ? 'weeks' : 'months'}
        </span>
      </div>
    </section>
  );
}
