import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { PaymentMetric } from '../../types/sales';
import { formatCurrency, formatCurrencyWhole, formatPercent } from '../../utils/analytics';

interface PaymentBreakdownChartProps {
  metrics: PaymentMetric[];
  selectedPayment: string;
  onSelectPayment: (method: string) => void;
}

interface PaymentTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: PaymentMetric }>;
}

function PaymentTooltip({ active, payload }: PaymentTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3.5 py-2.5 text-xs min-w-[180px]">
      <div className="font-semibold text-slate-900 mb-1.5">{item.method}</div>
      <div className="space-y-1 tabular-nums">
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Revenue</span>
          <span className="font-mono font-semibold text-slate-900">{formatCurrency(item.revenue)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Share</span>
          <span className="font-mono text-slate-700">{formatPercent(item.revenueShare)}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Items · Orders</span>
          <span className="font-mono text-slate-700">
            {item.units} · {item.uniqueOrders}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-slate-500">Avg item value</span>
          <span className="font-mono text-slate-700">{formatCurrency(item.avgItemValue)}</span>
        </div>
      </div>
    </div>
  );
}

export function PaymentBreakdownChart({
  metrics,
  selectedPayment,
  onSelectPayment,
}: PaymentBreakdownChartProps) {
  const [viewMode, setViewMode] = useState<'donut' | 'bars'>('donut');
  const totalRevenue = metrics.reduce((sum, m) => sum + m.revenue, 0);
  const totalUnits = metrics.reduce((sum, m) => sum + m.units, 0);

  const handleToggle = (method: string) => {
    onSelectPayment(selectedPayment === method ? 'ALL' : method);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Payment Mix</h3>
          <p className="text-xs text-slate-500 mt-0.5">Click any method to filter the dashboard</p>
        </div>
        <div
          className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80 shrink-0"
          role="group"
          aria-label="Payment chart style"
        >
          <button
            type="button"
            onClick={() => setViewMode('donut')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'donut'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Donut
          </button>
          <button
            type="button"
            onClick={() => setViewMode('bars')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'bars'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Bars
          </button>
        </div>
      </div>

      {metrics.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-500 min-h-[240px]">
          No payment data matches your filters.
        </div>
      ) : viewMode === 'donut' ? (
        <div className="flex-1 flex flex-col justify-between gap-4">
          <div className="relative h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={metrics}
                  dataKey="revenue"
                  nameKey="method"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={84}
                  paddingAngle={2}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                  onClick={(entry) => {
                    const clickedMethod =
                      (entry as { method?: string; payload?: PaymentMetric })?.method ??
                      (entry as { payload?: PaymentMetric })?.payload?.method;
                    if (clickedMethod) handleToggle(clickedMethod);
                  }}
                >
                  {metrics.map((entry) => {
                    const isDimmed = selectedPayment !== 'ALL' && selectedPayment !== entry.method;
                    return (
                      <Cell
                        key={entry.method}
                        fill={entry.color}
                        fillOpacity={isDimmed ? 0.3 : 1}
                        className="cursor-pointer outline-none"
                      />
                    );
                  })}
                </Pie>
                <Tooltip content={<PaymentTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] text-slate-500">Total</span>
              <span className="text-lg font-mono font-semibold text-slate-900 tabular-nums">
                {formatCurrencyWhole(totalRevenue)}
              </span>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {totalUnits} items
              </span>
            </div>
          </div>

          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {metrics.map((m) => {
              const active = selectedPayment === m.method;
              return (
                <button
                  key={m.method}
                  type="button"
                  onClick={() => handleToggle(m.method)}
                  className={`w-full flex items-center justify-between py-2.5 px-2 -mx-2 rounded-md text-left transition-colors cursor-pointer ${
                    active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: m.color }}
                    />
                    <span className="text-xs font-medium text-slate-800 truncate">{m.method}</span>
                    <span className="text-xs text-slate-400 font-mono tabular-nums">
                      {m.units} items
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                    <span className="text-slate-500">{formatPercent(m.revenueShare)}</span>
                    <span className="font-semibold text-slate-900 w-16 text-right">
                      {formatCurrencyWhole(m.revenue)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-center space-y-4 py-2">
          {metrics.map((m) => {
            const active = selectedPayment === m.method;
            return (
              <button
                key={m.method}
                type="button"
                onClick={() => handleToggle(m.method)}
                className={`w-full text-left p-2.5 -mx-2.5 rounded-lg transition-colors cursor-pointer ${
                  active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <span className="text-sm font-medium text-slate-900">{m.method}</span>
                  <div className="flex items-baseline gap-2 font-mono text-xs tabular-nums">
                    <span className="font-semibold text-slate-900">{formatCurrency(m.revenue)}</span>
                    <span className="text-slate-500">{formatPercent(m.revenueShare)}</span>
                  </div>
                </div>
                <div className="h-2.5 w-full bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className="h-full rounded-sm transition-all duration-200"
                    style={{
                      width: `${Math.max(2, m.revenueShare * 100)}%`,
                      backgroundColor: m.color,
                      opacity: selectedPayment !== 'ALL' && !active ? 0.35 : 1,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1.5 font-mono tabular-nums">
                  <span>
                    {m.units} items · {m.uniqueOrders} orders
                  </span>
                  <span>Avg item {formatCurrency(m.avgItemValue)}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
