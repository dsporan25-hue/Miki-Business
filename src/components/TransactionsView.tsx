import React, { useMemo, useState } from 'react';
import {
  Search,
  Milk,
  ShoppingCart,
  Coins,
  Pencil,
  Trash2,
  Plus,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import type { CustomerPayment, Expense, MilkSale } from '../types/models';
import {
  buildUnifiedActivityList,
  formatActivityTimestamp,
  formatCurrency,
  getLocalDateString,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
} from '../utils/accounting';
import { ConfirmDialog } from './ConfirmDialog';

interface TransactionsViewProps {
  onOpenAddSale: () => void;
  onEditSale: (sale: MilkSale) => void;
  onOpenAddPayment: () => void;
  onEditPayment: (payment: CustomerPayment) => void;
  onOpenAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
}

type TxFilter = 'all' | 'sale' | 'payment' | 'expense';

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  onOpenAddSale,
  onEditSale,
  onOpenAddPayment,
  onEditPayment,
  onOpenAddExpense,
  onEditExpense,
}) => {
  const {
    milkSales,
    customerPayments,
    expenses,
    settings,
    deleteMilkSale,
    deleteCustomerPayment,
    deleteExpense,
  } = useBusiness();
  const sym = settings.currencySymbol || '৳';
  const todayStr = getLocalDateString();

  const [filter, setFilter] = useState<TxFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  const allItems = useMemo(
    () => buildUnifiedActivityList(milkSales, customerPayments, expenses),
    [milkSales, customerPayments, expenses],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter((item) => {
      if (filter !== 'all' && item.kind !== filter) return false;
      if (dateFilter && item.date !== dateFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
      );
    });
  }, [allItems, filter, searchQuery, dateFilter]);

  const totals = useMemo(() => {
    let salesTotal = 0;
    let paymentsTotal = 0;
    let expenseTotal = 0;
    for (const item of filteredItems) {
      if (item.kind === 'sale') salesTotal += item.amount;
      if (item.kind === 'payment') paymentsTotal += item.amount;
      if (item.kind === 'expense') expenseTotal += item.amount;
    }
    return { salesTotal, paymentsTotal, expenseTotal };
  }, [filteredItems]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F2540] dark:text-white">
            সকল লেনদেন
          </h1>
          <p className="text-xs sm:text-sm text-[#536E8C] dark:text-[#91ADC9] mt-0.5">
            দুধ বিক্রি, পেমেন্ট ও বাজার খরচের সম্পূর্ণ ইতিহাস ({filteredItems.length}টি)
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenAddSale}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#0A6ED1] hover:bg-[#0858A8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            বিক্রি
          </button>
          <button
            type="button"
            onClick={onOpenAddPayment}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#139445] hover:bg-[#0E7A38] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Coins className="w-4 h-4" />
            জমা
          </button>
          <button
            type="button"
            onClick={onOpenAddExpense}
            className="min-h-[42px] px-3.5 rounded-xl bg-[#D91E36] hover:bg-[#B8142B] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <ShoppingCart className="w-4 h-4" />
            খরচ
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl bg-[#EAF4FF] dark:bg-[#10263F] border border-[#C6DFF9] dark:border-[#1E446E] p-3 sm:p-4">
          <p className="text-[11px] sm:text-xs font-medium text-[#184473] dark:text-[#9AC6F7]">দুধ বিক্রি</p>
          <p className="text-sm sm:text-lg font-extrabold font-num text-[#094C9E] dark:text-[#7CC0FF] mt-0.5 truncate">
            {formatCurrency(totals.salesTotal, sym)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#EAFAF0] dark:bg-[#0F2A1D] border border-[#BCE9CE] dark:border-[#1E5238] p-3 sm:p-4">
          <p className="text-[11px] sm:text-xs font-medium text-[#155C32] dark:text-[#86EFAC]">জমা আদায়</p>
          <p className="text-sm sm:text-lg font-extrabold font-num text-[#0D6E33] dark:text-[#5BE093] mt-0.5 truncate">
            {formatCurrency(totals.paymentsTotal, sym)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FFF0F2] dark:bg-[#30151C] border border-[#F8C9D2] dark:border-[#5D2634] p-3 sm:p-4">
          <p className="text-[11px] sm:text-xs font-medium text-[#8A1828] dark:text-[#FDA4AF]">মোট খরচ</p>
          <p className="text-sm sm:text-lg font-extrabold font-num text-[#B8142B] dark:text-[#FF7A8F] mt-0.5 truncate">
            {formatCurrency(totals.expenseTotal, sym)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white dark:bg-[#101F32] border border-[#DCE8F8] dark:border-[#1E3552] p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#647E9B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="নাম, পণ্য বা নোট দিয়ে খুঁজুন..."
              aria-label="লেনদেন খুঁজুন"
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#F4F8FD] dark:bg-[#0B192B] border border-[#CBDCF0] dark:border-[#243E5E] text-sm text-[#10253F] dark:text-[#EAF2FC]"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="তারিখ দিয়ে ফিল্টার"
              className="min-h-[44px] px-3 rounded-xl bg-[#F4F8FD] dark:bg-[#0B192B] border border-[#CBDCF0] dark:border-[#243E5E] text-sm text-[#10253F] dark:text-[#EAF2FC]"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="min-h-[44px] px-3 rounded-xl border border-[#CBDCF0] dark:border-[#243E5E] text-xs font-semibold text-[#0A5EC7] dark:text-[#66AEFF]"
              >
                সব তারিখ
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#EEF4FB] dark:bg-[#0B192B]">
          {(
            [
              { id: 'all', label: 'সব' },
              { id: 'sale', label: 'বিক্রি' },
              { id: 'payment', label: 'জমা' },
              { id: 'expense', label: 'খরচ' },
            ] as Array<{ id: TxFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white dark:bg-[#193352] text-[#0A5EC7] dark:text-[#7FB8FF] shadow-xs'
                  : 'text-[#526D8B] dark:text-[#8CA8C6]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions List */}
      <div className="rounded-2xl bg-white dark:bg-[#101F32] border border-[#DCE8F8] dark:border-[#1E3552] divide-y divide-[#EAF1FA] dark:divide-[#1D324D] overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-[#536E8C] dark:text-[#91ADC9]">
            {allItems.length === 0
              ? 'এখনো কোনো লেনদেন সংরক্ষণ করা হয়নি।'
              : 'নির্বাচিত ফিল্টারে কোনো লেনদেন পাওয়া যায়নি।'}
          </div>
        ) : (
          filteredItems.map((item) => (
            <div
              key={item.id}
              className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F7FAFE] dark:hover:bg-[#152840] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    item.kind === 'sale'
                      ? 'bg-[#E6F2FF] dark:bg-[#142D4A] text-[#0A6ED1] dark:text-[#60A5FA]'
                      : item.kind === 'expense'
                      ? 'bg-[#FDECEF] dark:bg-[#3A1922] text-[#D91E36] dark:text-[#FB7185]'
                      : 'bg-[#FFF5D6] dark:bg-[#3A2D10] text-[#C98A00] dark:text-[#FCD34D]'
                  }`}
                >
                  {item.kind === 'sale' && <Milk className="w-5 h-5" />}
                  {item.kind === 'expense' && <ShoppingCart className="w-5 h-5" />}
                  {item.kind === 'payment' && <Coins className="w-5 h-5" />}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-bold text-[#10253F] dark:text-[#EAF2FC] truncate">
                      {item.title}
                    </p>
                    {item.kind === 'sale' && item.paymentMethod && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                          item.paymentMethod === 'cash'
                            ? 'bg-[#DCFCE7] dark:bg-[#133824] text-[#0E6E35] dark:text-[#6EE7A0]'
                            : item.paymentStatus === 'partial'
                            ? 'bg-[#FEF3C7] dark:bg-[#3A2B10] text-[#9A5300] dark:text-[#FCD34D]'
                            : 'bg-[#FEE2E2] dark:bg-[#3A1919] text-[#B91C1C] dark:text-[#FCA5A5]'
                        }`}
                      >
                        {getPaymentMethodLabel(item.paymentMethod)}
                        {item.paymentStatus ? ` · ${getPaymentStatusLabel(item.paymentStatus)}` : ''}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#5A7592] dark:text-[#8CA8C6] truncate mt-0.5">
                    {item.subtitle} · {formatActivityTimestamp(item.date, item.recordedAt, todayStr, settings.dateFormat)}
                  </p>
                  {item.kind === 'sale' && item.paidAmount !== undefined && item.dueAmount !== undefined && (
                    <p className="text-[11px] font-num text-[#4D6988] dark:text-[#98B4D4] mt-0.5">
                      জমা: {formatCurrency(item.paidAmount, sym)} · বাকি: {formatCurrency(item.dueAmount, sym)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <span
                  className={`text-sm sm:text-base font-extrabold font-num whitespace-nowrap mr-1 ${
                    item.isIncome
                      ? 'text-[#0E8A38] dark:text-[#5BE093]'
                      : 'text-[#D91E36] dark:text-[#FF7A8F]'
                  }`}
                >
                  {formatCurrency(item.amount, sym)}
                </span>
                <button
                  type="button"
                  aria-label={`${item.title} সম্পাদনা`}
                  onClick={() => {
                    if (item.kind === 'sale' && item.sale) onEditSale(item.sale);
                    if (item.kind === 'payment' && item.payment) onEditPayment(item.payment);
                    if (item.kind === 'expense' && item.expense) onEditExpense(item.expense);
                  }}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#4E6987] dark:text-[#9BB4CF] hover:bg-[#EAF1FA] dark:hover:bg-[#1E3552]"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`${item.title} মুছুন`}
                  onClick={() =>
                    setConfirmState({
                      title: 'লেনদেন মুছে ফেলবেন?',
                      description: `"${item.title}" (${formatCurrency(item.amount, sym)}) স্থায়ীভাবে মুছে যাবে। আপনি কি নিশ্চিত?`,
                      onConfirm: () => {
                        if (item.kind === 'sale' && item.sale) deleteMilkSale(item.sale.id);
                        if (item.kind === 'payment' && item.payment) {
                          deleteCustomerPayment(item.payment.id);
                        }
                        if (item.kind === 'expense' && item.expense) deleteExpense(item.expense.id);
                      },
                    })
                  }
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmState)}
        onClose={() => setConfirmState(null)}
        onConfirm={() => confirmState?.onConfirm()}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel="হ্যাঁ, মুছে ফেলুন"
      />
    </div>
  );
};
