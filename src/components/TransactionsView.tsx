import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Search } from 'lucide-react';
import { DrilldownSelection, OrderSummary, SalesLineItem } from '../types/sales';
import { formatCurrencyExact, formatFullDate } from '../utils/salesAnalytics';

interface TransactionsViewProps {
  items: SalesLineItem[];
  orders: OrderSummary[];
  onDrilldown: (selection: DrilldownSelection) => void;
}

type TableMode = 'items' | 'orders';
type ItemSortKey = 'date' | 'orderNumber' | 'product' | 'price' | 'paymentMethod';
type OrderSortKey = 'date' | 'orderNumber' | 'itemCount' | 'totalRevenue';

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  items,
  orders,
  onDrilldown,
}) => {
  const [mode, setMode] = useState<TableMode>('items');
  const [query, setQuery] = useState('');
  const [itemSortKey, setItemSortKey] = useState<ItemSortKey>('date');
  const [itemSortAsc, setItemSortAsc] = useState(false);
  const [orderSortKey, setOrderSortKey] = useState<OrderSortKey>('date');
  const [orderSortAsc, setOrderSortAsc] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    const base = normalizedQuery
      ? items.filter(
          (i) =>
            i.orderNumber.toLowerCase().includes(normalizedQuery) ||
            i.product.toLowerCase().includes(normalizedQuery) ||
            i.paymentMethod.toLowerCase().includes(normalizedQuery) ||
            i.date.includes(normalizedQuery)
        )
      : items;

    return [...base].sort((a, b) => {
      let cmp = 0;
      if (itemSortKey === 'price') {
        cmp = a.price - b.price;
      } else {
        cmp = a[itemSortKey].localeCompare(b[itemSortKey]);
      }
      if (cmp === 0) cmp = a.orderNumber.localeCompare(b.orderNumber);
      return itemSortAsc ? cmp : -cmp;
    });
  }, [items, normalizedQuery, itemSortKey, itemSortAsc]);

  const filteredOrders = useMemo(() => {
    const base = normalizedQuery
      ? orders.filter(
          (o) =>
            o.orderNumber.toLowerCase().includes(normalizedQuery) ||
            o.date.includes(normalizedQuery) ||
            o.paymentMethods.some((pm) => pm.toLowerCase().includes(normalizedQuery)) ||
            o.items.some((i) => i.product.toLowerCase().includes(normalizedQuery))
        )
      : orders;

    return [...base].sort((a, b) => {
      let cmp = 0;
      if (orderSortKey === 'itemCount') cmp = a.itemCount - b.itemCount;
      else if (orderSortKey === 'totalRevenue') cmp = a.totalRevenue - b.totalRevenue;
      else cmp = a[orderSortKey].localeCompare(b[orderSortKey]);
      if (cmp === 0) cmp = a.orderNumber.localeCompare(b.orderNumber);
      return orderSortAsc ? cmp : -cmp;
    });
  }, [orders, normalizedQuery, orderSortKey, orderSortAsc]);

  const toggleItemSort = (key: ItemSortKey) => {
    if (itemSortKey === key) setItemSortAsc(!itemSortAsc);
    else {
      setItemSortKey(key);
      setItemSortAsc(key === 'product' || key === 'paymentMethod');
    }
  };

  const toggleOrderSort = (key: OrderSortKey) => {
    if (orderSortKey === key) setOrderSortAsc(!orderSortAsc);
    else {
      setOrderSortKey(key);
      setOrderSortAsc(false);
    }
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('items')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'items'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Line Items ({filteredItems.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('orders')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'orders'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Grouped Orders ({filteredOrders.length})
            </button>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click any row to open order details
          </span>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order ID, product, date..."
            aria-label="Search transactions"
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        {mode === 'items' ? (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6">
                  <button
                    type="button"
                    onClick={() => toggleItemSort('orderNumber')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Order #
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleItemSort('date')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Date
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleItemSort('product')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Product
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleItemSort('paymentMethod')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Payment Method
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-6 text-right">
                  <button
                    type="button"
                    onClick={() => toggleItemSort('price')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Price
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                    No line items match "{query}".
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => onDrilldown({ type: 'order', orderNumber: item.orderNumber })}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-6 font-mono text-xs font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap">
                      {item.orderNumber}
                      {item.isMultiItemOrder && (
                        <span className="ml-2 text-slate-400 font-sans font-normal">
                          · {item.orderItemCount} items
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {item.date}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                      {item.product}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {item.paymentMethod}
                    </td>
                    <td className="py-2.5 px-6 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-50 whitespace-nowrap">
                      {formatCurrencyExact(item.price)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-6">
                  <button
                    type="button"
                    onClick={() => toggleOrderSort('orderNumber')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Order #
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleOrderSort('date')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Date
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">Items Included</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleOrderSort('itemCount')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Qty
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-6 text-right">
                  <button
                    type="button"
                    onClick={() => toggleOrderSort('totalRevenue')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                  >
                    Order Total
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                    No orders match "{query}".
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr
                    key={order.orderNumber}
                    onClick={() => onDrilldown({ type: 'order', orderNumber: order.orderNumber })}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-6 font-mono text-xs font-medium text-blue-600 dark:text-blue-400 whitespace-nowrap">
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatFullDate(order.date)}
                    </td>
                    <td className="py-3 px-4 text-slate-900 dark:text-slate-100">
                      {order.items.map((x) => x.product).join(' · ')}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {order.paymentMethods.join(' + ')}
                      {order.isSplitPayment && (
                        <span className="ml-1.5 text-amber-600 dark:text-amber-400 font-medium">
                          (Split)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {order.itemCount}
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-50 whitespace-nowrap">
                      {formatCurrencyExact(order.totalRevenue)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};
