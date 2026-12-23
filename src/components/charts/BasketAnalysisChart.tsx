import { useMemo } from 'react';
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
import type { OrderSummary, SaleRecord } from '../../types/sales';
import {
  computeBasketAnalysis,
  formatCurrency,
  formatCurrencyWhole,
  formatDateShort,
  formatPercent,
} from '../../utils/analytics';

interface BasketAnalysisChartProps {
  records: SaleRecord[];
  fullOrderMap: Map<string, OrderSummary>;
  onSelectProduct: (product: string) => void;
}

export function BasketAnalysisChart({
  records,
  fullOrderMap,
  onSelectProduct,
}: BasketAnalysisChartProps) {
  const analysis = useMemo(
    () => computeBasketAnalysis(records, fullOrderMap),
    [records, fullOrderMap]
  );

  const totalOrders = analysis.singleOrders.length + analysis.multiOrders.length;
  const singleRevenue = analysis.singleOrders.reduce((s, o) => s + o.totalRevenue, 0);
  const multiRevenue = analysis.multiOrders.reduce((s, o) => s + o.totalRevenue, 0);

  const comparisonData = [
    {
      name: 'Single-Item Orders',
      orders: analysis.singleOrders.length,
      revenue: singleRevenue,
      aov: analysis.avgSingleValue,
      color: '#64748B',
    },
    {
      name: 'Multi-Item Orders (2 items)',
      orders: analysis.multiOrders.length,
      revenue: multiRevenue,
      aov: analysis.avgMultiValue,
      color: '#2563EB',
    },
  ];

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="mb-5">
          <h3 className="text-base font-semibold text-slate-900">
            Order Basket Composition &amp; Value Lift
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Comparing single-item purchases against multi-item orders and split-payment checkouts
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-center">
          <div className="lg:col-span-3 h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonData}
                layout="vertical"
                margin={{ top: 8, right: 24, left: 16, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v: number) => formatCurrencyWhole(v)}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                  axisLine={{ stroke: '#E2E8F0' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={170}
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 500 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  formatter={(value) => [formatCurrency(Number(value ?? 0)), 'Avg Order Value']}
                  contentStyle={{
                    borderRadius: '8px',
                    borderColor: '#E2E8F0',
                    fontSize: '12px',
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Bar dataKey="aov" name="Avg Order Value" radius={[0, 4, 4, 0]} barSize={32}>
                  {comparisonData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-2 grid grid-cols-2 gap-4 border-t lg:border-t-0 lg:border-l border-slate-200 pt-4 lg:pt-0 lg:pl-6 tabular-nums">
            <div>
              <div className="text-xs text-slate-500">Multi-item share</div>
              <div className="text-2xl font-mono font-semibold text-slate-900 mt-1">
                {totalOrders > 0 ? formatPercent(analysis.multiOrders.length / totalOrders) : '0%'}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {analysis.multiOrders.length} of {totalOrders} orders
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Basket AOV lift</div>
              <div className="text-2xl font-mono font-semibold text-blue-700 mt-1">
                {analysis.avgSingleValue > 0
                  ? `+${formatPercent(
                      (analysis.avgMultiValue - analysis.avgSingleValue) / analysis.avgSingleValue,
                      0
                    )}`
                  : '—'}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                {formatCurrency(analysis.avgMultiValue)} vs {formatCurrency(analysis.avgSingleValue)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Split-payment orders</div>
              <div className="text-2xl font-mono font-semibold text-slate-900 mt-1">
                {analysis.splitPaymentOrders.length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                2 payment methods in 1 order
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Same-method multi</div>
              <div className="text-2xl font-mono font-semibold text-slate-900 mt-1">
                {analysis.samePaymentMultiOrders.length}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Single payment method
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">
              Frequently Co-Purchased Product Pairs
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Products bought together inside the same order number. Click any product name to
              filter.
            </p>
          </div>

          {analysis.coOccurrences.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No multi-item orders in the active filter selection.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="text-left font-medium py-2 pr-3">Product Pairing</th>
                    <th className="text-right font-medium py-2 px-2">Times</th>
                    <th className="text-right font-medium py-2 pl-2">Combined Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analysis.coOccurrences.map((pair) => (
                    <tr key={pair.pairKey} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-slate-800">
                          <button
                            type="button"
                            onClick={() => onSelectProduct(pair.productA)}
                            className="font-medium hover:text-blue-700 hover:underline text-left cursor-pointer"
                          >
                            {pair.productA}
                          </button>
                          <span className="text-slate-400">+</span>
                          <button
                            type="button"
                            onClick={() => onSelectProduct(pair.productB)}
                            className="font-medium hover:text-blue-700 hover:underline text-left cursor-pointer"
                          >
                            {pair.productB}
                          </button>
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {pair.orders.join(', ')}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {pair.count}×
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono font-medium text-slate-900 tabular-nums">
                        {formatCurrency(pair.combinedRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">Split-Payment Orders Ledger</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Orders where line items were settled across two distinct payment methods
            </p>
          </div>

          {analysis.splitPaymentOrders.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No split-payment orders in the current filter selection.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="text-left font-medium py-2 pr-3">Order · Date</th>
                    <th className="text-left font-medium py-2 px-2">Methods Used</th>
                    <th className="text-right font-medium py-2 pl-2">Order Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analysis.splitPaymentOrders.map((order) => (
                    <tr key={order.orderNumber} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3">
                        <div className="font-mono font-semibold text-slate-900">
                          {order.orderNumber}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatDateShort(order.date)}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-slate-700">
                        <div>{order.paymentMethods.join(' + ')}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[230px]">
                          {order.items.map((i) => i.product).join(' · ')}
                        </div>
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(order.totalRevenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
