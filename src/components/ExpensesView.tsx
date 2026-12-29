import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { DEFAULT_EXPENSE_CATEGORIES, type Expense } from '../types/models';
import {
  formatCurrency,
  formatDisplayDate,
  formatTimeFromISO,
  getExpenseCategoryLabel,
  getLocalDateString,
  roundMoney,
} from '../utils/accounting';
import { ConfirmDialog } from './ConfirmDialog';

interface ExpensesViewProps {
  onOpenAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  onOpenAddExpense,
  onEditExpense,
}) => {
  const { expenses, settings, deleteExpense } = useBusiness();
  const sym = settings.currencySymbol || '৳';
  const today = getLocalDateString();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingExpense, setDeletingExpense] = useState<Expense | null>(null);

  const allCategories = useMemo(
    () => [
      { id: 'all', label: 'সব খরচ' },
      ...DEFAULT_EXPENSE_CATEGORIES,
      ...settings.customExpenseCategories.map((c) => ({ id: c, label: c })),
    ],
    [settings.customExpenseCategories],
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses
      .filter((e) => {
        if (selectedCategory !== 'all' && e.category !== selectedCategory) return false;
        if (dateFilter && e.date !== dateFilter) return false;
        if (q) {
          const match =
            e.productName.toLowerCase().includes(q) ||
            (e.description || '').toLowerCase().includes(q) ||
            getExpenseCategoryLabel(e.category).toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.recordedAt.localeCompare(a.recordedAt);
      });
  }, [expenses, selectedCategory, dateFilter, searchQuery]);

  const todayTotal = useMemo(
    () =>
      roundMoney(
        expenses.filter((e) => e.date === today).reduce((sum, e) => sum + e.totalAmount, 0),
      ),
    [expenses, today],
  );

  const filteredTotal = useMemo(
    () => roundMoney(filtered.reduce((sum, e) => sum + e.totalAmount, 0)),
    [filtered],
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111A16] dark:text-[#ECF3F0]">
            বাজার খরচ ও গোখাদ্য
          </h1>
          <p className="text-xs sm:text-sm text-[#5A6D63] dark:text-[#8CA397] mt-0.5">
            আজকের খরচ{' '}
            <strong className="font-num text-rose-700 dark:text-rose-400">
              {formatCurrency(todayTotal, sym)}
            </strong>{' '}
            · মোট {expenses.length}টি এন্ট্রি
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddExpense}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white text-sm font-semibold whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          নতুন খরচ যোগ করুন
        </button>
      </div>

      {/* Summary & Filters */}
      <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-[#64776D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="পণ্যের নাম বা বিবরণ খুঁজুন..."
              aria-label="খরচ খুঁজুন"
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#DAE2DD] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0]"
            />
          </div>

          <div className="sm:col-span-4 flex gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="তারিখ দিয়ে ফিল্টার"
              className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#DAE2DD] dark:border-[#243830] text-sm font-num text-[#111A16] dark:text-[#ECF3F0]"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="min-h-[44px] px-3 rounded-xl border border-[#CBD5CF] dark:border-[#243830] text-xs font-medium text-[#2A3932] dark:text-[#D1DFD8]"
              >
                সব
              </button>
            )}
          </div>

          <div className="sm:col-span-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 px-3 py-2 flex flex-col justify-center text-right">
            <span className="text-[11px] text-rose-700/80 dark:text-rose-300/80">তালিকার মোট</span>
            <span className="text-sm font-bold font-num text-rose-700 dark:text-rose-400">
              {formatCurrency(filteredTotal, sym)}
            </span>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {allCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-[#0D6B4E] text-white'
                  : 'bg-[#F0F4F2] dark:bg-[#0E1714] text-[#35463E] dark:text-[#B8C9C0] hover:bg-[#E4ECE7] dark:hover:bg-[#192B24]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Expense List */}
      <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-3">
            <p className="text-sm text-[#4F6158] dark:text-[#9BB0A5]">
              {expenses.length === 0
                ? 'এখনো কোনো বাজার খরচ সংরক্ষণ করা হয়নি।'
                : 'নির্বাচিত ফিল্টারে কোনো খরচ পাওয়া যায়নি।'}
            </p>
            {expenses.length === 0 && (
              <button
                type="button"
                onClick={onOpenAddExpense}
                className="min-h-[44px] px-4 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white text-sm font-semibold"
              >
                প্রথম বাজার খরচ লিখুন
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#EDF2EF] dark:divide-[#1E3028]">
            {filtered.map((exp) => (
              <div
                key={exp.id}
                className="px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#111A16] dark:text-[#ECF3F0] truncate">
                    {exp.productName}
                  </p>
                  <p className="text-xs text-[#5A6D63] dark:text-[#8CA397] mt-0.5 truncate">
                    {getExpenseCategoryLabel(exp.category)} · {exp.quantity} {exp.unit}
                    {!exp.isDirectTotal && exp.unitPrice > 0
                      ? ` × ${formatCurrency(exp.unitPrice, sym)}`
                      : ' (সরাসরি মোট)'}
                    {' · '}
                    {formatDisplayDate(exp.date, settings.dateFormat)}
                    {exp.recordedAt ? ` · ${formatTimeFromISO(exp.recordedAt)}` : ''}
                  </p>
                  {exp.description && (
                    <p className="text-xs text-[#64776D] dark:text-[#869C91] mt-0.5 truncate">
                      {exp.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm sm:text-base font-bold font-num text-rose-700 dark:text-rose-400 whitespace-nowrap">
                    {formatCurrency(exp.totalAmount, sym)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onEditExpense(exp)}
                    aria-label={`${exp.productName} সম্পাদনা`}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#5A6D63] dark:text-[#9BB0A5] hover:bg-[#F1F5F3] dark:hover:bg-[#1B2B25]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingExpense(exp)}
                    aria-label={`${exp.productName} মুছুন`}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deletingExpense)}
        onClose={() => setDeletingExpense(null)}
        onConfirm={() => {
          if (deletingExpense) deleteExpense(deletingExpense.id);
        }}
        title="খরচের হিসাব মুছে ফেলবেন?"
        description={`"${deletingExpense?.productName || ''}" (${formatCurrency(deletingExpense?.totalAmount || 0, sym)}) স্থায়ীভাবে মুছে যাবে।`}
        confirmLabel="হ্যাঁ, মুছে ফেলুন"
      />
    </div>
  );
};
