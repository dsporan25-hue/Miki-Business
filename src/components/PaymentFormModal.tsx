import React, { useEffect, useMemo, useState } from 'react';
import { ModalSheet } from './ModalSheet';
import { useBusiness } from '../context/BusinessContext';
import type { CustomerPayment } from '../types/models';
import {
  calculateCustomerAccountSummary,
  formatCurrency,
  getLocalDateString,
} from '../utils/accounting';

interface PaymentFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultCustomerId?: string;
  editingPayment?: CustomerPayment | null;
  onRequestNewCustomer?: () => void;
}

export const PaymentFormModal: React.FC<PaymentFormModalProps> = ({
  open,
  onClose,
  defaultCustomerId,
  editingPayment,
  onRequestNewCustomer,
}) => {
  const { customers, milkSales, customerPayments, settings, saveCustomerPayment } = useBusiness();
  const sym = settings.currencySymbol || '৳';

  const [customerId, setCustomerId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getLocalDateString());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingPayment) {
      setCustomerId(editingPayment.customerId);
      setAmount(String(editingPayment.amount));
      setDate(editingPayment.date);
      setNote(editingPayment.note || '');
    } else {
      setCustomerId(defaultCustomerId || customers[0]?.id || '');
      setAmount('');
      setDate(getLocalDateString());
      setNote('');
    }
  }, [open, editingPayment, defaultCustomerId, customers]);

  const selectedSummary = useMemo(() => {
    const cust = customers.find((c) => c.id === customerId);
    if (!cust) return null;
    return calculateCustomerAccountSummary(cust, milkSales, customerPayments);
  }, [customers, customerId, milkSales, customerPayments]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) {
      setError('দয়া করে একটি কাস্টমার নির্বাচন করুন।');
      return;
    }
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('পেমেন্টের সঠিক পরিমাণ লিখুন।');
      return;
    }
    const saved = saveCustomerPayment({
      id: editingPayment?.id,
      customerId,
      amount: amt,
      date,
      note,
    });
    if (!saved) {
      setError('পেমেন্ট সংরক্ষণ করা যায়নি।');
      return;
    }
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingPayment ? 'পেমেন্ট সম্পাদনা' : 'কাস্টমার পেমেন্ট গ্রহণ'}
      subtitle="আংশিক বা একাধিক কিস্তিতে পেমেন্ট সংরক্ষণ করা যাবে"
    >
      {customers.length === 0 ? (
        <div className="py-6 text-center space-y-4">
          <p className="text-sm text-[#4F6158] dark:text-[#9BB0A5]">
            পেমেন্ট গ্রহণ করার আগে অন্তত একজন কাস্টমার নিবন্ধন করুন।
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestNewCustomer?.();
            }}
            className="min-h-[46px] px-5 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white text-sm font-semibold"
          >
            নতুন কাস্টমার নিবন্ধন করুন
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="pay-customer" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
              কাস্টমার *
            </label>
            <select
              id="pay-customer"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {selectedSummary && (
            <div className="rounded-xl bg-[#F6F8F7] dark:bg-[#0F1915] border border-[#E2E8E4] dark:border-[#1F3029] px-4 py-3 flex items-center justify-between gap-3">
              <div className="text-xs text-[#52655B] dark:text-[#9BB0A5] space-y-0.5">
                <p>মোট বিল: <span className="font-num font-semibold text-[#111A16] dark:text-[#ECF3F0]">{formatCurrency(selectedSummary.totalBill, sym)}</span></p>
                <p>পরিশোধিত: <span className="font-num font-semibold text-[#0D6B4E] dark:text-[#4DD0A2]">{formatCurrency(selectedSummary.totalPaid, sym)}</span></p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#52655B] dark:text-[#9BB0A5]">বর্তমান বাকি</p>
                <p className={`text-lg font-bold font-num ${selectedSummary.outstandingDue > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-[#0D6B4E] dark:text-[#4DD0A2]'}`}>
                  {formatCurrency(selectedSummary.outstandingDue, sym)}
                </p>
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="pay-amount" className="text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8]">
                পেমেন্টের পরিমাণ ({sym}) *
              </label>
              {selectedSummary && selectedSummary.outstandingDue > 0 && !editingPayment && (
                <button
                  type="button"
                  onClick={() => setAmount(String(selectedSummary.outstandingDue))}
                  className="text-xs font-medium text-[#0D6B4E] dark:text-[#4DD0A2] hover:underline"
                >
                  সম্পূর্ণ বাকি বসান
                </button>
              )}
            </div>
            <input
              id="pay-amount"
              type="number"
              step="1"
              min="1"
              inputMode="decimal"
              placeholder="যেমন: 300"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-lg font-num font-semibold text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="pay-date" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
                পেমেন্টের তারিখ *
              </label>
              <input
                id="pay-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm font-num text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
              />
            </div>

            <div>
              <label htmlFor="pay-note" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
                পেমেন্ট নোট (ঐচ্ছিক)
              </label>
              <input
                id="pay-note"
                type="text"
                maxLength={300}
                placeholder="নগদ / বিকাশ"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-4 rounded-xl border border-[#CBD5CF] dark:border-[#243830] text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="min-h-[46px] px-6 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white text-sm font-semibold"
            >
              {editingPayment ? 'আপডেট করুন' : 'পেমেন্ট সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      )}
    </ModalSheet>
  );
};
