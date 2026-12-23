import { RotateCcw } from 'lucide-react';
import type { DashboardFilters, OrderTypeFilter } from '../types/sales';
import { formatMonthShort } from '../utils/analytics';

interface FilterBarProps {
  filters: DashboardFilters;
  minDate: string;
  maxDate: string;
  months: string[];
  products: string[];
  paymentMethods: string[];
  hasActiveFilters: boolean;
  onChange: (patch: Partial<DashboardFilters>) => void;
  onReset: () => void;
}

function getMonthRange(ym: string, minDate: string, maxDate: string): { start: string; end: string } {
  const [y, m] = ym.split('-').map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const rawStart = `${ym}-01`;
  const rawEnd = `${ym}-${String(lastDay).padStart(2, '0')}`;
  return {
    start: rawStart < minDate ? minDate : rawStart,
    end: rawEnd > maxDate ? maxDate : rawEnd,
  };
}

export function FilterBar({
  filters,
  minDate,
  maxDate,
  months,
  products,
  paymentMethods,
  hasActiveFilters,
  onChange,
  onReset,
}: FilterBarProps) {
  const isAllDates = filters.startDate === minDate && filters.endDate === maxDate;

  return (
    <section
      aria-label="Global dashboard filters"
      className="bg-sky-200 border border-sky-300 rounded-xl px-4 py-3.5 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {/* Month quick presets */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-700 whitespace-nowrap">Period</span>
          <div className="inline-flex items-center p-0.5 bg-sky-300/45 rounded-lg border border-sky-300/80">
            <button
              type="button"
              onClick={() => onChange({ startDate: minDate, endDate: maxDate })}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                isAllDates
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              All
            </button>
            {months.map((ym) => {
              const range = getMonthRange(ym, minDate, maxDate);
              const active = filters.startDate === range.start && filters.endDate === range.end;
              return (
                <button
                  key={ym}
                  type="button"
                  onClick={() => onChange({ startDate: range.start, endDate: range.end })}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {formatMonthShort(ym)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom date inputs */}
        <div className="flex items-center gap-1.5">
          <label className="sr-only" htmlFor="filter-start-date">
            Start date
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            min={minDate}
            max={filters.endDate || maxDate}
            onChange={(e) => onChange({ startDate: e.target.value })}
            className="h-9 px-2.5 text-xs font-mono text-slate-800 bg-white border border-sky-300 rounded-lg focus:outline-none focus:border-blue-600"
          />
          <span className="text-xs text-slate-600">to</span>
          <label className="sr-only" htmlFor="filter-end-date">
            End date
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            min={filters.startDate || minDate}
            max={maxDate}
            onChange={(e) => onChange({ endDate: e.target.value })}
            className="h-9 px-2.5 text-xs font-mono text-slate-800 bg-white border border-sky-300 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>

        <div className="hidden xl:block h-5 w-px bg-sky-300" aria-hidden="true" />

        {/* Payment Method selector */}
        <div className="flex items-center gap-2">
          <label htmlFor="filter-payment" className="text-xs font-medium text-slate-700 whitespace-nowrap">
            Payment
          </label>
          <select
            id="filter-payment"
            value={filters.paymentMethod}
            onChange={(e) => onChange({ paymentMethod: e.target.value })}
            className="h-8 pl-2.5 pr-7 text-xs font-medium text-slate-800 bg-white border border-sky-300 rounded-lg focus:outline-none focus:border-blue-600 cursor-pointer"
          >
            <option value="ALL">All methods</option>
            {paymentMethods.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>
        </div>

        {/* Product selector */}
        <div className="flex items-center gap-2">
          <label htmlFor="filter-product" className="text-xs font-medium text-slate-700 whitespace-nowrap">
            Product
          </label>
          <select
            id="filter-product"
            value={filters.product}
            onChange={(e) => onChange({ product: e.target.value })}
            className="h-8 pl-2.5 pr-7 text-xs font-medium text-slate-800 bg-white border border-sky-300 rounded-lg focus:outline-none focus:border-blue-600 max-w-[220px] cursor-pointer"
          >
            <option value="ALL">All products ({products.length})</option>
            {products.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {/* Order Type toggle */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-700 whitespace-nowrap">Basket</span>
          <div className="inline-flex items-center p-0.5 bg-sky-300/45 rounded-lg border border-sky-300/80">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'single', label: 'Single' },
                { id: 'multi', label: 'Multi-Item' },
              ] as Array<{ id: OrderTypeFilter; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChange({ orderType: opt.id })}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  filters.orderType === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-700 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="ml-auto inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-slate-900 bg-white/80 hover:bg-white border border-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filters
          </button>
        )}
      </div>
    </section>
  );
}
