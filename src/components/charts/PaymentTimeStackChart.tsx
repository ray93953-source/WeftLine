import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { SaleRecord } from '../../types/sales';
import {
  computePaymentTimeStack,
  formatCurrency,
  formatCurrencyWhole,
  getPaymentColor,
  type PaymentTimeRow,
} from '../../utils/analytics';

interface PaymentTimeStackChartProps {
  records: SaleRecord[];
  paymentMethods: string[];
}

interface StackTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string; payload: PaymentTimeRow }>;
  normalized: boolean;
}

function StackTooltip({ active, payload, normalized }: StackTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3.5 py-2.5 text-xs min-w-[200px]">
      <div className="font-semibold text-slate-900 mb-1.5">{row.label}</div>
      <div className="space-y-1 tabular-nums">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span
                className="w-2 h-2 rounded-xs inline-block"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-medium text-slate-900">
              {normalized ? `${Number(entry.value).toFixed(1)}%` : formatCurrency(Number(entry.value))}
            </span>
          </div>
        ))}
        <div className="pt-1.5 mt-1.5 border-t border-slate-100 flex items-center justify-between">
          <span className="text-slate-500">Period total</span>
          <span className="font-mono font-semibold text-slate-900">
            {formatCurrency(row.totalRevenue)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function PaymentTimeStackChart({ records, paymentMethods }: PaymentTimeStackChartProps) {
  const [granularity, setGranularity] = useState<'weekly' | 'monthly'>('weekly');
  const [normalized, setNormalized] = useState(false);

  const data = useMemo(
    () => computePaymentTimeStack(records, paymentMethods, granularity, normalized),
    [records, paymentMethods, granularity, normalized]
  );

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Payment Method Mix Over Time</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Track how Credit Card, Debit Card, eWallet, and Cash revenue evolve across periods
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80"
            role="group"
            aria-label="Stack scale"
          >
            <button
              type="button"
              onClick={() => setNormalized(false)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !normalized
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Stacked Dollars
            </button>
            <button
              type="button"
              onClick={() => setNormalized(true)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                normalized
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              100% Share
            </button>
          </div>

          <div
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80"
            role="group"
            aria-label="Stack period"
          >
            <button
              type="button"
              onClick={() => setGranularity('weekly')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                granularity === 'weekly'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setGranularity('monthly')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                granularity === 'monthly'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly
            </button>
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="h-[340px] flex items-center justify-center text-sm text-slate-500">
          No time-series payment data for the current selection.
        </div>
      ) : (
        <div className="h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            {normalized ? (
              <AreaChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v: number) => `${v}%`}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={46}
                />
                <Tooltip content={<StackTooltip normalized={true} />} />
                {paymentMethods.map((pm, idx) => (
                  <Area
                    key={pm}
                    type="monotone"
                    dataKey={pm}
                    stackId="1"
                    stroke={getPaymentColor(pm, idx)}
                    fill={getPaymentColor(pm, idx)}
                    fillOpacity={0.78}
                  />
                ))}
              </AreaChart>
            ) : (
              <BarChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                />
                <YAxis
                  tickFormatter={(v: number) => formatCurrencyWhole(v)}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={false}
                  width={62}
                />
                <Tooltip content={<StackTooltip normalized={false} />} cursor={{ fill: '#F1F5F9' }} />
                {paymentMethods.map((pm, idx) => (
                  <Bar
                    key={pm}
                    dataKey={pm}
                    stackId="a"
                    fill={getPaymentColor(pm, idx)}
                    maxBarSize={48}
                  />
                ))}
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-5 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
        {paymentMethods.map((pm, idx) => (
          <span key={pm} className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-xs inline-block"
              style={{ backgroundColor: getPaymentColor(pm, idx) }}
            />
            {pm}
          </span>
        ))}
      </div>
    </section>
  );
}
