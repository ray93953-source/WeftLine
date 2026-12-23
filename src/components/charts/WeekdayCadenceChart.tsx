import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { WeekdayMetric } from '../../types/sales';
import { formatCurrency, formatCurrencyWhole } from '../../utils/analytics';

interface WeekdayCadenceChartProps {
  weekdays: WeekdayMetric[];
}

interface WeekdayTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: WeekdayMetric }>;
}

function WeekdayTooltip({ active, payload }: WeekdayTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const w = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3.5 py-2.5 text-xs min-w-[190px]">
      <div className="font-semibold text-slate-900 mb-1.5">{w.dayName}</div>
      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Total revenue</span>
          <span className="font-mono font-semibold text-slate-900">{formatCurrency(w.revenue)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Avg per active day</span>
          <span className="font-mono text-teal-700">{formatCurrency(w.avgDailyRevenue)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Orders · Units</span>
          <span className="font-mono text-slate-700">
            {w.orders} · {w.units}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Active {w.shortDay}s</span>
          <span className="font-mono text-slate-600">{w.calendarOccurrences}</span>
        </div>
      </div>
    </div>
  );
}

export function WeekdayCadenceChart({ weekdays }: WeekdayCadenceChartProps) {
  const [chartStyle, setChartStyle] = useState<'bar' | 'radar'>('bar');
  const [metric, setMetric] = useState<'revenue' | 'avgDailyRevenue' | 'units'>('revenue');

  const maxValue = Math.max(...weekdays.map((w) => w[metric]), 0);
  const peakDay = weekdays.reduce<WeekdayMetric | null>(
    (best, w) => (!best || w[metric] > best[metric] ? w : best),
    null
  );

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Day-of-Week Sales Cadence</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {peakDay && peakDay[metric] > 0
              ? `Strongest day: ${peakDay.dayName} (${
                  metric === 'units'
                    ? `${peakDay.units} items`
                    : formatCurrency(peakDay[metric])
                })`
              : 'Distribution of sales volume across Monday through Sunday'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80"
            role="group"
            aria-label="Weekday metric"
          >
            {(
              [
                { id: 'revenue', label: 'Total Revenue' },
                { id: 'avgDailyRevenue', label: 'Avg / Day' },
                { id: 'units', label: 'Units' },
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

          <div
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80"
            role="group"
            aria-label="Weekday chart type"
          >
            <button
              type="button"
              onClick={() => setChartStyle('bar')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                chartStyle === 'bar'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bar
            </button>
            <button
              type="button"
              onClick={() => setChartStyle('radar')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                chartStyle === 'radar'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Radar
            </button>
          </div>
        </div>
      </div>

      <div className="h-[340px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartStyle === 'bar' ? (
            <BarChart data={weekdays} margin={{ top: 12, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="shortDay"
                tick={{ fill: '#334155', fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: '#E2E8F0' }}
              />
              <YAxis
                tickFormatter={(v: number) =>
                  metric === 'units' ? String(v) : formatCurrencyWhole(v)
                }
                tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                tickLine={false}
                axisLine={false}
                width={60}
              />
              <Tooltip content={<WeekdayTooltip />} cursor={{ fill: '#F1F5F9' }} />
              <Bar dataKey={metric} radius={[4, 4, 0, 0]} maxBarSize={44}>
                {weekdays.map((w) => (
                  <Cell
                    key={w.dayName}
                    fill={w[metric] === maxValue && maxValue > 0 ? '#2563EB' : '#94A3B8'}
                  />
                ))}
              </Bar>
            </BarChart>
          ) : (
            <RadarChart cx="50%" cy="50%" outerRadius="74%" data={weekdays}>
              <PolarGrid stroke="#CBD5E1" />
              <PolarAngleAxis
                dataKey="shortDay"
                tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
              />
              <PolarRadiusAxis
                angle={90}
                tick={{ fill: '#64748B', fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                tickFormatter={(v: number) =>
                  metric === 'units' ? String(v) : formatCurrencyWhole(v)
                }
              />
              <Tooltip content={<WeekdayTooltip />} />
              <Radar
                name={metric}
                dataKey={metric}
                stroke="#2563EB"
                strokeWidth={2}
                fill="#2563EB"
                fillOpacity={0.22}
              />
            </RadarChart>
          )}
        </ResponsiveContainer>
      </div>
    </section>
  );
}
