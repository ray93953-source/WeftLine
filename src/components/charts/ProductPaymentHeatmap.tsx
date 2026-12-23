import { useMemo, useState } from 'react';
import type { ProductMetric } from '../../types/sales';
import { formatCurrencyWhole, getPaymentColor } from '../../utils/analytics';

interface ProductPaymentHeatmapProps {
  products: ProductMetric[];
  paymentMethods: string[];
  selectedProduct: string;
  selectedPayment: string;
  onSelectCell: (product: string, paymentMethod: string) => void;
}

export function ProductPaymentHeatmap({
  products,
  paymentMethods,
  selectedProduct,
  selectedPayment,
  onSelectCell,
}: ProductPaymentHeatmapProps) {
  const [metric, setMetric] = useState<'revenue' | 'units'>('revenue');

  const { maxVal, colTotals, grandTotal } = useMemo(() => {
    let max = 0;
    const totals: Record<string, number> = {};
    for (const pm of paymentMethods) totals[pm] = 0;
    let grand = 0;

    for (const p of products) {
      for (const pm of paymentMethods) {
        const cell = p.paymentBreakdown[pm];
        const v = cell ? cell[metric] : 0;
        if (v > max) max = v;
        totals[pm] = (totals[pm] ?? 0) + v;
        grand += v;
      }
    }

    return { maxVal: max, colTotals: totals, grandTotal: grand };
  }, [products, paymentMethods, metric]);

  const getCellBg = (val: number) => {
    if (val <= 0 || maxVal <= 0) return 'rgba(248, 250, 252, 1)';
    const ratio = val / maxVal;
    const alpha = 0.1 + ratio * 0.78;
    return `rgba(37, 99, 235, ${alpha.toFixed(3)})`;
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Product × Payment Method Heatmap
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any cell to cross-filter by that exact product and payment method
          </p>
        </div>
        <div
          className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80 self-start sm:self-auto"
          role="group"
          aria-label="Heatmap metric"
        >
          <button
            type="button"
            onClick={() => setMetric('revenue')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              metric === 'revenue'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Revenue ($)
          </button>
          <button
            type="button"
            onClick={() => setMetric('units')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              metric === 'units'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Units Sold
          </button>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-500">
          No records match the current filter selection.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left font-medium text-slate-500 py-2.5 pr-4 min-w-[200px]">
                  Product
                </th>
                {paymentMethods.map((pm, idx) => (
                  <th key={pm} className="text-right font-medium text-slate-600 py-2.5 px-2 min-w-[105px]">
                    <span className="inline-flex items-center justify-end gap-1.5">
                      <span
                        className="w-2 h-2 rounded-xs inline-block"
                        style={{ backgroundColor: getPaymentColor(pm, idx) }}
                      />
                      {pm}
                    </span>
                  </th>
                ))}
                <th className="text-right font-semibold text-slate-800 py-2.5 pl-4 min-w-[90px]">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => {
                const rowTotal = metric === 'revenue' ? p.revenue : p.units;
                return (
                  <tr key={p.product} className="hover:bg-slate-50/60">
                    <td className="py-2 pr-4 font-medium text-slate-800">
                      <div className="truncate max-w-[230px]" title={p.product}>
                        {p.product}
                      </div>
                    </td>
                    {paymentMethods.map((pm) => {
                      const cell = p.paymentBreakdown[pm];
                      const val = cell ? cell[metric] : 0;
                      const ratio = maxVal > 0 ? val / maxVal : 0;
                      const isHigh = ratio >= 0.55;
                      const isActive =
                        selectedProduct === p.product && selectedPayment === pm;

                      return (
                        <td key={pm} className="p-1">
                          <button
                            type="button"
                            onClick={() => onSelectCell(p.product, pm)}
                            title={`${p.product} via ${pm}: ${
                              cell
                                ? `${formatCurrencyWhole(cell.revenue)} (${cell.units} units)`
                                : '$0 (0 units)'
                            }`}
                            className={`w-full h-9 px-2.5 rounded-md font-mono tabular-nums text-right transition-transform duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                              isActive ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                            } ${
                              val === 0
                                ? 'text-slate-300'
                                : isHigh
                                ? 'text-white font-semibold'
                                : 'text-slate-900 font-medium'
                            }`}
                            style={{ backgroundColor: getCellBg(val) }}
                          >
                            {val === 0
                              ? '—'
                              : metric === 'revenue'
                              ? formatCurrencyWhole(val)
                              : `${val}`}
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-2 pl-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {metric === 'revenue' ? formatCurrencyWhole(rowTotal) : rowTotal}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50/70">
                <td className="py-2.5 pr-4 font-semibold text-slate-800">Column Total</td>
                {paymentMethods.map((pm) => (
                  <td
                    key={pm}
                    className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums"
                  >
                    {metric === 'revenue'
                      ? formatCurrencyWhole(colTotals[pm] ?? 0)
                      : colTotals[pm] ?? 0}
                  </td>
                ))}
                <td className="py-2.5 pl-4 text-right font-mono font-bold text-blue-700 tabular-nums">
                  {metric === 'revenue' ? formatCurrencyWhole(grandTotal) : grandTotal}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
