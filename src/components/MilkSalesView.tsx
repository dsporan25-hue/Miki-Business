import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  UserPlus,
  Wallet,
  ArrowLeft,
  Pencil,
  Trash2,
  Phone,
  MapPin,
  ChevronRight,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import type { Customer, CustomerPayment, MilkSale } from '../types/models';
import {
  buildCustomerLedger,
  calculateCustomerAccountSummary,
  formatCurrency,
  formatDisplayDate,
  formatLiters,
  formatTimeFromISO,
  getPaymentMethodLabel,
  getPaymentStatusLabel,
} from '../utils/accounting';
import { ConfirmDialog } from './ConfirmDialog';

interface MilkSalesViewProps {
  onOpenNewCustomer: () => void;
  onEditCustomer: (customer: Customer) => void;
  onOpenAddSale: (customerId?: string) => void;
  onEditSale: (sale: MilkSale) => void;
  onOpenAddPayment: (customerId?: string) => void;
  onEditPayment: (payment: CustomerPayment) => void;
}

export const MilkSalesView: React.FC<MilkSalesViewProps> = ({
  onOpenNewCustomer,
  onEditCustomer,
  onOpenAddSale,
  onEditSale,
  onOpenAddPayment,
  onEditPayment,
}) => {
  const {
    customers,
    milkSales,
    customerPayments,
    settings,
    deleteCustomer,
    deleteMilkSale,
    deleteCustomerPayment,
  } = useBusiness();
  const sym = settings.currencySymbol || '৳';

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'due'>('all');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    onConfirm: () => void;
  } | null>(null);

  const summaries = useMemo(
    () =>
      customers
        .map((c) => calculateCustomerAccountSummary(c, milkSales, customerPayments))
        .sort((a, b) => {
          if (b.outstandingDue !== a.outstandingDue) return b.outstandingDue - a.outstandingDue;
          return a.customer.name.localeCompare(b.customer.name, 'bn');
        }),
    [customers, milkSales, customerPayments],
  );

  const filteredSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return summaries.filter((item) => {
      if (filterMode === 'due' && item.outstandingDue <= 0) return false;
      if (!q) return true;
      return (
        item.customer.name.toLowerCase().includes(q) ||
        (item.customer.phone || '').toLowerCase().includes(q) ||
        (item.customer.address || '').toLowerCase().includes(q)
      );
    });
  }, [summaries, searchQuery, filterMode]);

  const totalDueAll = useMemo(
    () => summaries.reduce((sum, s) => sum + Math.max(0, s.outstandingDue), 0),
    [summaries],
  );

  const activeSummary = useMemo(
    () => summaries.find((s) => s.customer.id === selectedCustomerId) || null,
    [summaries, selectedCustomerId],
  );

  const activeLedger = useMemo(() => {
    if (!selectedCustomerId) return [];
    return buildCustomerLedger(selectedCustomerId, milkSales, customerPayments);
  }, [selectedCustomerId, milkSales, customerPayments]);

  const renderCustomerDetail = () => {
    if (!activeSummary) {
      return (
        <div className="hidden lg:flex h-full min-h-[420px] rounded-2xl bg-white dark:bg-[#131E1A] border border-dashed border-[#CFD9D3] dark:border-[#243830] flex-col items-center justify-center text-center p-8 gap-3">
          <p className="text-base font-semibold text-[#2A3932] dark:text-[#C5D5CD]">
            বিস্তারিত হিসাব দেখতে একটি কাস্টমার নির্বাচন করুন
          </p>
          <p className="text-sm text-[#5A6D63] dark:text-[#8CA397] max-w-sm">
            মোট দুধ ক্রয়, মোট বিল, পরিশোধিত টাকা, বকেয়া এবং সকল বিক্রির ও পেমেন্টের ইতিহাস এখানে দেখা যাবে।
          </p>
        </div>
      );
    }

    const { customer, totalLiters, totalBill, totalPaid, outstandingDue } = activeSummary;

    return (
      <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] overflow-hidden flex flex-col">
        {/* Detail Header */}
        <div className="p-5 border-b border-[#EDF2EF] dark:border-[#1E3028] space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSelectedCustomerId(null)}
                aria-label="কাস্টমার তালিকায় ফিরুন"
                className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 -mt-1 flex items-center justify-center rounded-xl text-[#2A3932] dark:text-[#D1DFD8] hover:bg-[#F1F5F3] dark:hover:bg-[#1B2B25] shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-[#111A16] dark:text-[#ECF3F0] truncate">
                  {customer.name}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5A6D63] dark:text-[#8CA397] mt-1">
                  {customer.phone && (
                    <span className="inline-flex items-center gap-1 font-num">
                      <Phone className="w-3 h-3" />
                      {customer.phone}
                    </span>
                  )}
                  {customer.address && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {customer.address}
                    </span>
                  )}
                </div>
                {customer.notes && (
                  <p className="text-xs text-[#64776D] dark:text-[#869C91] mt-1">{customer.notes}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onEditCustomer(customer)}
                aria-label={`${customer.name} সম্পাদনা করুন`}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#4F6158] dark:text-[#9BB0A5] hover:bg-[#F1F5F3] dark:hover:bg-[#1B2B25]"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setConfirmState({
                    title: 'কাস্টমার মুছে ফেলবেন?',
                    description: `"${customer.name}" এবং তার সব বিক্রি ও পেমেন্টের হিসাব স্থায়ীভাবে মুছে যাবে। আপনি কি নিশ্চিত?`,
                    onConfirm: () => {
                      deleteCustomer(customer.id, true);
                      setSelectedCustomerId(null);
                    },
                  })
                }
                aria-label={`${customer.name} মুছুন`}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Customer Account Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] p-3">
              <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">মোট দুধ</p>
              <p className="text-base font-bold font-num text-[#111A16] dark:text-[#ECF3F0] mt-0.5">
                {formatLiters(totalLiters)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] p-3">
              <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">মোট বিল</p>
              <p className="text-base font-bold font-num text-[#111A16] dark:text-[#ECF3F0] mt-0.5">
                {formatCurrency(totalBill, sym)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] p-3">
              <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">মোট পরিশোধ</p>
              <p className="text-base font-bold font-num text-[#0D6B4E] dark:text-[#4DD0A2] mt-0.5">
                {formatCurrency(totalPaid, sym)}
              </p>
            </div>
            <div className="rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] p-3">
              <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">বর্তমান বাকি</p>
              <p
                className={`text-base font-bold font-num mt-0.5 ${
                  outstandingDue > 0
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-[#0D6B4E] dark:text-[#4DD0A2]'
                }`}
              >
                {formatCurrency(outstandingDue, sym)}
              </p>
            </div>
          </div>

          {/* Customer Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenAddSale(customer.id)}
              className="flex-1 min-w-[140px] min-h-[46px] px-4 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              দুধ বিক্রি যোগ
            </button>
            <button
              type="button"
              onClick={() => onOpenAddPayment(customer.id)}
              className="flex-1 min-w-[140px] min-h-[46px] px-4 rounded-xl border border-[#0D6B4E] dark:border-[#4DD0A2] text-[#0D6B4E] dark:text-[#4DD0A2] hover:bg-[#EDF5F1] dark:hover:bg-[#193028] text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Wallet className="w-4 h-4" />
              পেমেন্ট গ্রহণ
            </button>
          </div>
        </div>

        {/* Transaction History */}
        <div className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#111A16] dark:text-[#ECF3F0]">
              সম্পূর্ণ লেনদেন ইতিহাস ({activeLedger.length})
            </h3>
            <span className="text-xs text-[#64776D] dark:text-[#869C91]">নতুন থেকে পুরাতন</span>
          </div>

          {activeLedger.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#5A6D63] dark:text-[#8CA397]">
              এই কাস্টমারের কোনো বিক্রি বা পেমেন্ট এখনো যুক্ত হয়নি।
            </div>
          ) : (
            <div className="divide-y divide-[#EDF2EF] dark:divide-[#1E3028]">
              {activeLedger.map((entry) => (
                <div key={entry.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-semibold text-[#111A16] dark:text-[#ECF3F0]">
                        {entry.title}
                      </p>
                      {entry.kind === 'sale' && entry.paymentMethod && (
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                            entry.paymentMethod === 'cash'
                              ? 'bg-[#DCFCE7] dark:bg-[#133824] text-[#0E6E35] dark:text-[#6EE7A0]'
                              : entry.paymentStatus === 'partial'
                              ? 'bg-[#FEF3C7] dark:bg-[#3A2B10] text-[#9A5300] dark:text-[#FCD34D]'
                              : 'bg-[#FEE2E2] dark:bg-[#3A1919] text-[#B91C1C] dark:text-[#FCA5A5]'
                          }`}
                        >
                          {getPaymentMethodLabel(entry.paymentMethod)}
                          {entry.paymentStatus ? ` · ${getPaymentStatusLabel(entry.paymentStatus)}` : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">
                      {entry.subtitle} · {formatDisplayDate(entry.date, settings.dateFormat)}
                      {entry.recordedAt ? ` · ${formatTimeFromISO(entry.recordedAt)}` : ''}
                    </p>
                    {entry.kind === 'sale' && entry.paidAmount !== undefined && entry.dueAmount !== undefined && (
                      <p className="text-[11px] font-num text-[#3F564A] dark:text-[#9BB4A7]">
                        জমা: <strong className="text-[#0E7A38] dark:text-[#5BE093]">{formatCurrency(entry.paidAmount, sym)}</strong>
                        {' · '}
                        বাকি: <strong className={entry.dueAmount > 0 ? 'text-[#C05600] dark:text-[#FBBF24]' : 'text-[#0E7A38] dark:text-[#5BE093]'}>{formatCurrency(entry.dueAmount, sym)}</strong>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-sm sm:text-base font-bold font-num whitespace-nowrap ${
                        entry.kind === 'payment'
                          ? 'text-[#0D6B4E] dark:text-[#4DD0A2]'
                          : 'text-[#111A16] dark:text-[#ECF3F0]'
                      }`}
                    >
                      {entry.kind === 'payment' ? '-' : ''}
                      {formatCurrency(entry.amount, sym)}
                    </span>

                    <button
                      type="button"
                      onClick={() => {
                        if (entry.kind === 'sale' && entry.sale) onEditSale(entry.sale);
                        if (entry.kind === 'payment' && entry.payment) onEditPayment(entry.payment);
                      }}
                      aria-label={`${entry.title} সম্পাদনা`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#5A6D63] dark:text-[#9BB0A5] hover:bg-[#F1F5F3] dark:hover:bg-[#1B2B25]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({
                          title: entry.kind === 'sale' ? 'বিক্রি মুছে ফেলবেন?' : 'পেমেন্ট মুছে ফেলবেন?',
                          description: `এই ${formatCurrency(entry.amount, sym)} লেনদেনটি মুছে ফেললে কাস্টমারের বকেয়া হিসাব স্বয়ংক্রিয়ভাবে পুনরায় হিসাব হবে।`,
                          onConfirm: () => {
                            if (entry.kind === 'sale' && entry.sale) deleteMilkSale(entry.sale.id);
                            if (entry.kind === 'payment' && entry.payment) {
                              deleteCustomerPayment(entry.payment.id);
                            }
                          },
                        })
                      }
                      aria-label={`${entry.title} মুছুন`}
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
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 ${selectedCustomerId ? 'hidden lg:flex' : ''}`}>
        <div>
          <h1 className="text-2xl font-bold text-[#111A16] dark:text-[#ECF3F0]">
            দুধ বিক্রি ও কাস্টমার হিসাব
          </h1>
          <p className="text-xs sm:text-sm text-[#5A6D63] dark:text-[#8CA397] mt-0.5">
            মোট {customers.length} জন কাস্টমার · সর্বমোট বাকি{' '}
            <strong className="font-num text-amber-700 dark:text-amber-400">
              {formatCurrency(totalDueAll, sym)}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenNewCustomer}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-[#CBD5CF] dark:border-[#243830] bg-white dark:bg-[#131E1A] hover:bg-[#F1F5F3] dark:hover:bg-[#1B2B25] text-sm font-medium text-[#111A16] dark:text-[#ECF3F0] whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            নতুন কাস্টমার
          </button>
          <button
            type="button"
            onClick={() => onOpenAddSale()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white text-sm font-semibold whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            দুধ বিক্রি যোগ
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Customer List Column */}
        <div className={`lg:col-span-5 space-y-3 ${selectedCustomerId ? 'hidden lg:block' : ''}`}>
          {/* Search + Segmented Filter */}
          <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-3.5 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[#64776D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="নাম, মোবাইল বা ঠিকানা খুঁজুন..."
                aria-label="কাস্টমার খুঁজুন"
                className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#DAE2DD] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
              />
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F0F4F2] dark:bg-[#0E1714]">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  filterMode === 'all'
                    ? 'bg-white dark:bg-[#1A2B24] text-[#111A16] dark:text-[#ECF3F0] shadow-xs'
                    : 'text-[#52655B] dark:text-[#8CA397]'
                }`}
              >
                সব কাস্টমার ({summaries.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('due')}
                className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  filterMode === 'due'
                    ? 'bg-white dark:bg-[#1A2B24] text-amber-700 dark:text-amber-400 shadow-xs'
                    : 'text-[#52655B] dark:text-[#8CA397]'
                }`}
              >
                বাকি আছে ({summaries.filter((s) => s.outstandingDue > 0).length})
              </button>
            </div>
          </div>

          {/* List Items */}
          <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] divide-y divide-[#EDF2EF] dark:divide-[#1E3028] overflow-hidden">
            {filteredSummaries.length === 0 ? (
              <div className="py-10 px-6 text-center space-y-3">
                <p className="text-sm text-[#4F6158] dark:text-[#9BB0A5]">
                  {customers.length === 0
                    ? 'এখনো কোনো কাস্টমার নিবন্ধন করা হয়নি।'
                    : 'খোঁজার সাথে কোনো কাস্টমার মিলেনি।'}
                </p>
                {customers.length === 0 && (
                  <button
                    type="button"
                    onClick={onOpenNewCustomer}
                    className="min-h-[44px] px-4 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white text-sm font-semibold"
                  >
                    প্রথম কাস্টমার নিবন্ধন করুন
                  </button>
                )}
              </div>
            ) : (
              filteredSummaries.map((item) => {
                const isSelected = item.customer.id === selectedCustomerId;
                return (
                  <button
                    key={item.customer.id}
                    type="button"
                    onClick={() => setSelectedCustomerId(item.customer.id)}
                    className={`w-full text-left px-4 py-3.5 min-h-[68px] flex items-center justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-[#EAF4F0] dark:bg-[#173329]'
                        : 'hover:bg-[#F7FAF8] dark:hover:bg-[#16251F]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111A16] dark:text-[#ECF3F0] truncate">
                        {item.customer.name}
                      </p>
                      <p className="text-xs text-[#5A6D63] dark:text-[#8CA397] mt-0.5 truncate">
                        {formatLiters(item.totalLiters)} · বিল {formatCurrency(item.totalBill, sym)}
                        {item.customer.phone ? ` · ${item.customer.phone}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <p
                          className={`text-sm font-bold font-num ${
                            item.outstandingDue > 0
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-[#0D6B4E] dark:text-[#4DD0A2]'
                          }`}
                        >
                          {formatCurrency(item.outstandingDue, sym)}
                        </p>
                        <p className="text-[11px] text-[#64776D] dark:text-[#869C91]">
                          {item.outstandingDue > 0 ? 'বাকি' : 'পরিশোধিত'}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#8A9C92]" />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Customer Detail Column */}
        <div className={`lg:col-span-7 ${selectedCustomerId ? 'block' : 'hidden lg:block'}`}>
          {renderCustomerDetail()}
        </div>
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
