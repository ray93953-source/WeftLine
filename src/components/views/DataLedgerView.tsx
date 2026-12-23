import { ArrowUpDown, Download, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { OrderSummary, SaleRecord } from '../../types/sales';
import { buildOrderMap, formatCurrency, formatDateFull } from '../../utils/analytics';

interface DataLedgerViewProps {
  records: SaleRecord[];
  fullOrderMap: Map<string, OrderSummary>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onExportCsv: () => void;
}

type LineSortKey = 'orderNumber' | 'date' | 'product' | 'price' | 'paymentMethod';
type OrderSortKey = 'orderNumber' | 'date' | 'itemCount' | 'totalRevenue';

export function DataLedgerView({
  records,
  fullOrderMap,
  searchQuery,
  onSearchChange,
  onExportCsv,
}: DataLedgerViewProps) {
  const [groupMode, setGroupMode] = useState<'items' | 'orders'>('items');
  const [lineSortKey, setLineSortKey] = useState<LineSortKey>('date');
  const [lineSortDir, setLineSortDir] = useState<'asc' | 'desc'>('desc');
  const [orderSortKey, setOrderSortKey] = useState<OrderSortKey>('date');
  const [orderSortDir, setOrderSortDir] = useState<'asc' | 'desc'>('desc');

  const handleLineSort = (key: LineSortKey) => {
    if (lineSortKey === key) {
      setLineSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setLineSortKey(key);
      setLineSortDir(key === 'product' || key === 'paymentMethod' ? 'asc' : 'desc');
    }
  };

  const handleOrderSort = (key: OrderSortKey) => {
    if (orderSortKey === key) {
      setOrderSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setOrderSortKey(key);
      setOrderSortDir('desc');
    }
  };

  const sortedItems = useMemo(() => {
    return [...records].sort((a, b) => {
      const mul = lineSortDir === 'asc' ? 1 : -1;
      if (lineSortKey === 'price') return (a.price - b.price) * mul;
      return a[lineSortKey].localeCompare(b[lineSortKey]) * mul;
    });
  }, [records, lineSortKey, lineSortDir]);

  const groupedOrders = useMemo(() => {
    const filteredMap = buildOrderMap(records);
    const list = Array.from(filteredMap.values());
    return list.sort((a, b) => {
      const mul = orderSortDir === 'asc' ? 1 : -1;
      if (orderSortKey === 'itemCount') return (a.itemCount - b.itemCount) * mul;
      if (orderSortKey === 'totalRevenue') return (a.totalRevenue - b.totalRevenue) * mul;
      return a[orderSortKey].localeCompare(b[orderSortKey]) * mul;
    });
  }, [records, orderSortKey, orderSortDir]);

  const totalRevenue = useMemo(() => records.reduce((s, r) => s + r.price, 0), [records]);

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Sales Transaction Ledger</h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            Showing {records.length} line items across {groupedOrders.length} orders · Total{' '}
            {formatCurrency(totalRevenue)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search order, product, date..."
              aria-label="Search transactions"
              className="h-8 pl-8 pr-3 w-56 text-xs text-slate-800 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80"
            role="group"
            aria-label="Ledger row grouping"
          >
            <button
              type="button"
              onClick={() => setGroupMode('items')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                groupMode === 'items'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Line Items ({records.length})
            </button>
            <button
              type="button"
              onClick={() => setGroupMode('orders')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                groupMode === 'orders'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Grouped Orders ({groupedOrders.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            disabled={records.length === 0}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Filtered CSV
          </button>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-500">
          No matching transactions found for the current filters or search query.
        </div>
      ) : groupMode === 'items' ? (
        <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
              <tr className="text-slate-500">
                <th className="text-left font-medium py-3 pl-5 pr-3">
                  <button
                    type="button"
                    onClick={() => handleLineSort('orderNumber')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Order Number
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-left font-medium py-3 px-3">
                  <button
                    type="button"
                    onClick={() => handleLineSort('date')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Date
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-left font-medium py-3 px-3">
                  <button
                    type="button"
                    onClick={() => handleLineSort('product')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Product
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-left font-medium py-3 px-3">
                  <button
                    type="button"
                    onClick={() => handleLineSort('paymentMethod')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Payment Method
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-left font-medium py-3 px-3">Order Context</th>
                <th className="text-right font-medium py-3 pl-3 pr-5">
                  <button
                    type="button"
                    onClick={() => handleLineSort('price')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Price
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedItems.map((r) => {
                const fullOrder = fullOrderMap.get(r.orderNumber);
                return (
                  <tr key={r.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 pl-5 pr-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {r.orderNumber}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap tabular-nums">
                      {r.date}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-800">{r.product}</td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                      {r.paymentMethod}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                      {fullOrder?.isMultiItem
                        ? fullOrder.isSplitPayment
                          ? `${fullOrder.itemCount} items · Split payment`
                          : `${fullOrder.itemCount} items`
                        : 'Single item'}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(r.price)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
          <table className="w-full text-xs border-collapse">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 z-10">
              <tr className="text-slate-500">
                <th className="text-left font-medium py-3 pl-5 pr-3">
                  <button
                    type="button"
                    onClick={() => handleOrderSort('orderNumber')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Order Number
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-left font-medium py-3 px-3">
                  <button
                    type="button"
                    onClick={() => handleOrderSort('date')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Date
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-left font-medium py-3 px-3">Products in Order</th>
                <th className="text-left font-medium py-3 px-3">Payment Method(s)</th>
                <th className="text-right font-medium py-3 px-3">
                  <button
                    type="button"
                    onClick={() => handleOrderSort('itemCount')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Items
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="text-right font-medium py-3 pl-3 pr-5">
                  <button
                    type="button"
                    onClick={() => handleOrderSort('totalRevenue')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                  >
                    Order Total
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {groupedOrders.map((o) => (
                <tr key={o.orderNumber} className="hover:bg-slate-50/80">
                  <td className="py-2.5 pl-5 pr-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                    {o.orderNumber}
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    {formatDateFull(o.date)}
                  </td>
                  <td className="py-2.5 px-3 text-slate-800">
                    {o.items.map((item) => item.product).join(' · ')}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                    {o.paymentMethods.join(' + ')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                    {o.itemCount}
                  </td>
                  <td className="py-2.5 pl-3 pr-5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatCurrency(o.totalRevenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
