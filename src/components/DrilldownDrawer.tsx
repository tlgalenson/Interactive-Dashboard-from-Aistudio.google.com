import React, { useMemo } from 'react';
import { Filter, X } from 'lucide-react';
import { DrilldownSelection, SalesLineItem } from '../types/sales';
import { formatCurrencyExact, formatFullDate, roundMoney } from '../utils/salesAnalytics';

interface DrilldownDrawerProps {
  selection: DrilldownSelection;
  allItems: SalesLineItem[];
  onClose: () => void;
  onApplyFilter: (selection: NonNullable<DrilldownSelection>) => void;
}

export const DrilldownDrawer: React.FC<DrilldownDrawerProps> = ({
  selection,
  allItems,
  onClose,
  onApplyFilter,
}) => {
  const details = useMemo(() => {
    if (!selection) return null;

    let matching: SalesLineItem[] = [];
    let title = '';
    let subtitle = '';
    let canFilter = true;

    if (selection.type === 'order') {
      matching = allItems.filter((i) => i.orderNumber === selection.orderNumber);
      title = `Order ${selection.orderNumber}`;
      subtitle = matching[0] ? formatFullDate(matching[0].date) : '';
      canFilter = false;
    } else if (selection.type === 'product') {
      matching = allItems.filter((i) => i.product === selection.product);
      title = selection.product;
      subtitle = 'SKU Transaction History';
    } else if (selection.type === 'date') {
      matching = allItems.filter((i) => i.date === selection.date);
      title = formatFullDate(selection.date);
      subtitle = `Daily Sales Breakdown · ${selection.date}`;
    } else if (selection.type === 'payment') {
      matching = allItems.filter((i) => i.paymentMethod === selection.method);
      title = selection.method;
      subtitle = 'Payment Method Line Items';
    }

    const totalRevenue = roundMoney(matching.reduce((s, x) => s + x.price, 0));
    const uniqueOrders = new Set(matching.map((x) => x.orderNumber)).size;
    const paymentMethods = Array.from(new Set(matching.map((x) => x.paymentMethod)));

    return {
      title,
      subtitle,
      canFilter,
      matching: [...matching].sort((a, b) => b.date.localeCompare(a.date)),
      totalRevenue,
      uniqueOrders,
      paymentMethods,
    };
  }, [selection, allItems]);

  if (!selection || !details) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={details.title}
    >
      <aside
        className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
              {details.title}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {details.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary metrics */}
        <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
          <div className="p-4">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Revenue</div>
            <div className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
              {formatCurrencyExact(details.totalRevenue)}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Items</div>
            <div className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
              {details.matching.length}
            </div>
          </div>
          <div className="p-4">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Orders</div>
            <div className="text-base font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
              {details.uniqueOrders}
            </div>
          </div>
        </div>

        {details.canFilter && (
          <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                onApplyFilter(selection);
                onClose();
              }}
              className="w-full py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Filter className="w-3.5 h-3.5" />
              Filter entire dashboard to this selection
            </button>
          </div>
        )}

        {/* Line Item List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {details.matching.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              No transactions recorded for this selection.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {details.matching.map((item) => (
                <div key={item.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.product}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono">{item.orderNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{item.date}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.paymentMethod}</span>
                    </div>
                  </div>
                  <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-50 shrink-0">
                    {formatCurrencyExact(item.price)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
