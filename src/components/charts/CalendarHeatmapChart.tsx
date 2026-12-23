import { useMemo, useState } from 'react';
import type { CalendarCell, SaleRecord } from '../../types/sales';
import {
  computeCalendarWeeks,
  formatCurrency,
  formatCurrencyWhole,
  formatDateFull,
  formatDateShort,
} from '../../utils/analytics';

interface CalendarHeatmapChartProps {
  records: SaleRecord[];
  rangeStart: string;
  rangeEnd: string;
  onSelectDate: (date: string) => void;
}

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function CalendarHeatmapChart({
  records,
  rangeStart,
  rangeEnd,
  onSelectDate,
}: CalendarHeatmapChartProps) {
  const [metric, setMetric] = useState<'revenue' | 'units'>('revenue');
  const [hoveredCell, setHoveredCell] = useState<CalendarCell | null>(null);

  const { weeks, maxRevenue, maxUnits } = useMemo(
    () => computeCalendarWeeks(records, rangeStart, rangeEnd),
    [records, rangeStart, rangeEnd]
  );

  const maxVal = metric === 'revenue' ? maxRevenue : maxUnits;

  const getIntensityClass = (cell: CalendarCell) => {
    if (!cell.inRange) return 'bg-slate-50 border-slate-100 text-slate-300';
    const val = metric === 'revenue' ? cell.revenue : cell.units;
    if (val <= 0 || maxVal <= 0) return 'bg-slate-100/80 border-slate-200/80 text-slate-500';
    const ratio = val / maxVal;
    if (ratio < 0.25) return 'bg-blue-100 border-blue-200 text-blue-900';
    if (ratio < 0.5) return 'bg-blue-300 border-blue-400 text-slate-900';
    if (ratio < 0.75) return 'bg-blue-500 border-blue-600 text-white';
    return 'bg-blue-700 border-blue-800 text-white';
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Daily Activity Calendar Heatmap</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Every day from {formatDateFull(rangeStart)} to {formatDateFull(rangeEnd)}. Hover to
            inspect or click a date to isolate it.
          </p>
        </div>

        <div
          className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200/80 self-start sm:self-auto"
          role="group"
          aria-label="Calendar intensity metric"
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
            Revenue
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
            Units
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 overflow-x-auto">
          <div className="min-w-[540px]">
            <div className="grid grid-cols-[74px_repeat(7,minmax(0,1fr))] gap-1.5 mb-1.5">
              <div className="text-[11px] font-medium text-slate-400">Week</div>
              {WEEKDAY_LABELS.map((d) => (
                <div key={d} className="text-center text-[11px] font-medium text-slate-500">
                  {d}
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              {weeks.map((week, wIdx) => (
                <div
                  key={week[0]?.date ?? wIdx}
                  className="grid grid-cols-[74px_repeat(7,minmax(0,1fr))] gap-1.5 items-center"
                >
                  <div className="text-[11px] font-mono text-slate-500 tabular-nums whitespace-nowrap">
                    {formatDateShort(week[0].date)}
                  </div>
                  {week.map((cell) => (
                    <button
                      key={cell.date}
                      type="button"
                      disabled={!cell.inRange}
                      onMouseEnter={() => setHoveredCell(cell)}
                      onFocus={() => setHoveredCell(cell)}
                      onClick={() => {
                        if (cell.inRange) onSelectDate(cell.date);
                      }}
                      className={`h-12 rounded-lg border px-1.5 py-1 flex flex-col items-start justify-between text-left transition-transform duration-150 ${getIntensityClass(
                        cell
                      )} ${
                        cell.inRange
                          ? 'cursor-pointer hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-blue-600'
                          : 'cursor-default opacity-50'
                      }`}
                    >
                      <span className="text-[10px] font-mono opacity-80 leading-none">
                        {cell.dayOfMonth === 1 ? `${cell.monthLabel} 1` : cell.dayOfMonth}
                      </span>
                      <span className="text-[11px] font-mono font-semibold tabular-nums leading-none self-end">
                        {!cell.inRange
                          ? ''
                          : metric === 'revenue'
                          ? cell.revenue > 0
                            ? formatCurrencyWhole(cell.revenue)
                            : '—'
                          : cell.units > 0
                          ? `${cell.units}u`
                          : '—'}
                      </span>
                    </button>
                  ))}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 mt-4 text-[11px] text-slate-500">
              <span>Low</span>
              <span className="w-4 h-4 rounded-xs bg-slate-100 border border-slate-200 inline-block" />
              <span className="w-4 h-4 rounded-xs bg-blue-100 border border-blue-200 inline-block" />
              <span className="w-4 h-4 rounded-xs bg-blue-300 border border-blue-400 inline-block" />
              <span className="w-4 h-4 rounded-xs bg-blue-500 border border-blue-600 inline-block" />
              <span className="w-4 h-4 rounded-xs bg-blue-700 border border-blue-800 inline-block" />
              <span>Peak</span>
            </div>
          </div>
        </div>

        <div className="border-t xl:border-t-0 xl:border-l border-slate-200 pt-4 xl:pt-0 xl:pl-6">
          <div className="text-xs font-medium text-slate-500 mb-3">Selected Day Inspector</div>
          {hoveredCell && hoveredCell.inRange ? (
            <div className="space-y-3">
              <div>
                <div className="text-base font-semibold text-slate-900">
                  {formatDateFull(hoveredCell.date)}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Click the tile to filter the entire dashboard to this date
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 tabular-nums">
                <div>
                  <div className="text-xs text-slate-500">Revenue</div>
                  <div className="text-lg font-mono font-semibold text-slate-900">
                    {formatCurrency(hoveredCell.revenue)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Orders · Units</div>
                  <div className="text-lg font-mono font-semibold text-slate-900">
                    {hoveredCell.orders} · {hoveredCell.units}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100">
                <div className="text-xs text-slate-500">Top product on this date</div>
                <div className="text-sm font-medium text-slate-900 mt-0.5">
                  {hoveredCell.topProduct ?? 'No transactions recorded'}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 leading-relaxed">
              Hover over any calendar tile to inspect that day&apos;s exact revenue, unique order
              count, unit volume, and highest-earning product.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
