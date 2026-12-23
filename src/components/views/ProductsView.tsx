import { ArrowUpDown, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ProductMetric, SaleRecord } from '../../types/sales';
import {
  formatCurrency,
  formatDateShort,
  formatPercent,
} from '../../utils/analytics';
import { PriceVolumeScatterChart } from '../charts/PriceVolumeScatterChart';
import { ProductRankingChart } from '../charts/ProductRankingChart';

interface ProductsViewProps {
  records: SaleRecord[];
  products: ProductMetric[];
  selectedProduct: string;
  onSelectProduct: (product: string) => void;
}

type SortKey = 'revenue' | 'units' | 'unitPrice' | 'revenueShare' | 'multiItemCount' | 'product';

export function ProductsView({
  records,
  products,
  selectedProduct,
  onSelectProduct,
}: ProductsViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('revenue');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [inspectedProduct, setInspectedProduct] = useState<string | null>(null);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'product' ? 'asc' : 'desc');
    }
  };

  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => {
      const mul = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'product') {
        return a.product.localeCompare(b.product) * mul;
      }
      return (a[sortKey] - b[sortKey]) * mul;
    });
  }, [products, sortKey, sortDir]);

  const inspectedRecords = useMemo(() => {
    if (!inspectedProduct) return [];
    return records
      .filter((r) => r.product === inspectedProduct)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [records, inspectedProduct]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <ProductRankingChart
          products={products}
          selectedProduct={selectedProduct}
          onSelectProduct={onSelectProduct}
          height={380}
        />
        <PriceVolumeScatterChart
          products={products}
          selectedProduct={selectedProduct}
          onSelectProduct={onSelectProduct}
        />
      </div>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Product Performance Matrix</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any column header to sort, or click a product row to inspect its transactions
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {sortedProducts.length} products
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500">
                <th className="text-left font-medium py-3 pl-5 pr-3">
                  <button
                    type="button"
                    onClick={() => handleSort('product')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Product
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-left font-medium py-3 px-3">Price Tier</th>
                <th className="text-right font-medium py-3 px-3">
                  <button
                    type="button"
                    onClick={() => handleSort('unitPrice')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Unit Price
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-right font-medium py-3 px-3">
                  <button
                    type="button"
                    onClick={() => handleSort('units')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Units
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-right font-medium py-3 px-3">
                  <button
                    type="button"
                    onClick={() => handleSort('revenue')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Revenue
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-left font-medium py-3 px-3 min-w-[140px]">
                  <button
                    type="button"
                    onClick={() => handleSort('revenueShare')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Revenue Share
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-right font-medium py-3 px-3">
                  <button
                    type="button"
                    onClick={() => handleSort('multiItemCount')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    In Multi-Item
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-left font-medium py-3 px-3">Top Payment</th>
                <th className="text-right font-medium py-3 pl-3 pr-5">Active Span</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedProducts.map((p) => {
                const isInspected = inspectedProduct === p.product;
                return (
                  <tr
                    key={p.product}
                    onClick={() =>
                      setInspectedProduct(isInspected ? null : p.product)
                    }
                    className={`cursor-pointer transition-colors ${
                      isInspected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 pl-5 pr-3 font-medium text-slate-900 whitespace-nowrap">
                      {p.product}
                    </td>
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">{p.tier}</td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                      {formatCurrency(p.unitPrice)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-medium text-slate-900 tabular-nums">
                      {p.units}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(p.revenue)}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-slate-100 rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-blue-600 rounded-sm"
                            style={{ width: `${Math.max(3, p.revenueShare * 100)}%` }}
                          />
                        </div>
                        <span className="font-mono text-slate-600 tabular-nums w-10 text-right">
                          {formatPercent(p.revenueShare)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-600 tabular-nums">
                      {p.multiItemCount}
                    </td>
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {p.dominantPayment}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right font-mono text-slate-500 whitespace-nowrap tabular-nums">
                      {formatDateShort(p.firstSold)} – {formatDateShort(p.lastSold)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {inspectedProduct && (
        <section className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Transaction History: {inspectedProduct}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {inspectedRecords.length} matching line items ·{' '}
                {formatCurrency(inspectedRecords.reduce((s, r) => s + r.price, 0))} total
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onSelectProduct(selectedProduct === inspectedProduct ? 'ALL' : inspectedProduct)
                }
                className="px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {selectedProduct === inspectedProduct ? 'Remove Global Filter' : 'Filter Dashboard to Product'}
              </button>
              <button
                type="button"
                onClick={() => setInspectedProduct(null)}
                aria-label="Close transaction history"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="text-left font-medium py-2 pr-4">Order Number</th>
                  <th className="text-left font-medium py-2 px-3">Date</th>
                  <th className="text-left font-medium py-2 px-3">Payment Method</th>
                  <th className="text-right font-medium py-2 pl-3">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {inspectedRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-2 pr-4 font-mono font-medium text-slate-900">
                      {r.orderNumber}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600">{r.date}</td>
                    <td className="py-2 px-3 text-slate-700">{r.paymentMethod}</td>
                    <td className="py-2 pl-3 text-right font-mono font-semibold text-slate-900">
                      {formatCurrency(r.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
