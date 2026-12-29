import React, { useEffect, useState } from 'react';
import { ModalSheet } from './ModalSheet';
import { useBusiness } from '../context/BusinessContext';
import type { MilkSale } from '../types/models';
import { calculateSaleTotal, formatCurrency, getLocalDateString } from '../utils/accounting';

interface SaleFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultCustomerId?: string;
  editingSale?: MilkSale | null;
  onRequestNewCustomer?: () => void;
}

export const SaleFormModal: React.FC<SaleFormModalProps> = ({
  open,
  onClose,
  defaultCustomerId,
  editingSale,
  onRequestNewCustomer,
}) => {
  const { customers, settings, saveMilkSale } = useBusiness();
  const sym = settings.currencySymbol || '৳';

  const [customerId, setCustomerId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [pricePerLiter, setPricePerLiter] = useState('');
  const [date, setDate] = useState(getLocalDateString());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingSale) {
      setCustomerId(editingSale.customerId);
      setQuantity(String(editingSale.quantityLiters));
      setPricePerLiter(String(editingSale.pricePerLiter));
      setDate(editingSale.date);
      setNote(editingSale.note || '');
    } else {
      setCustomerId(defaultCustomerId || customers[0]?.id || '');
      setQuantity('');
      setPricePerLiter(String(settings.defaultMilkPrice));
      setDate(getLocalDateString());
      setNote('');
    }
  }, [open, editingSale, defaultCustomerId, customers, settings.defaultMilkPrice]);

  const totalAmount = calculateSaleTotal(Number(quantity), Number(pricePerLiter));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) {
      setError('দয়া করে একটি কাস্টমার নির্বাচন করুন।');
      return;
    }
    const qty = Number(quantity);
    const price = Number(pricePerLiter);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('দুধের সঠিক পরিমাণ (লিটার) লিখুন।');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError('প্রতি লিটারের সঠিক দাম লিখুন।');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('সঠিক তারিখ নির্বাচন করুন।');
      return;
    }

    const saved = saveMilkSale({
      id: editingSale?.id,
      customerId,
      quantityLiters: qty,
      pricePerLiter: price,
      date,
      note,
    });
    if (!saved) {
      setError('কাস্টমার খুঁজে পাওয়া যায়নি। আবার চেষ্টা করুন।');
      return;
    }
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingSale ? 'দুধ বিক্রি সম্পাদনা' : 'নতুন দুধ বিক্রি যোগ করুন'}
      subtitle="মোট টাকা = পরিমাণ × প্রতি লিটারের দাম"
    >
      {customers.length === 0 ? (
        <div className="py-6 text-center space-y-4">
          <p className="text-sm text-[#4F6158] dark:text-[#9BB0A5]">
            দুধ বিক্রি যোগ করার আগে অন্তত একজন কাস্টমার নিবন্ধন করুন।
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
            <label htmlFor="sale-customer" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
              কাস্টমার নির্বাচন করুন *
            </label>
            <select
              id="sale-customer"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}{c.phone ? ` (${c.phone})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sale-qty" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
                পরিমাণ (লিটার) *
              </label>
              <input
                id="sale-qty"
                type="number"
                step="0.1"
                min="0.1"
                inputMode="decimal"
                placeholder="যেমন: 5"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-base font-num text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
              />
            </div>

            <div>
              <label htmlFor="sale-price" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
                প্রতি লিটারের দাম ({sym}) *
              </label>
              <input
                id="sale-price"
                type="number"
                step="0.5"
                min="1"
                inputMode="decimal"
                value={pricePerLiter}
                onChange={(e) => setPricePerLiter(e.target.value)}
                required
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-base font-num text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#EAF4F0] dark:bg-[#173329] border border-[#CBE2D8] dark:border-[#245242] px-4 py-3 flex items-center justify-between">
            <span className="text-sm font-medium text-[#1D4032] dark:text-[#B9E2D1]">
              মোট বিল
            </span>
            <span className="text-2xl font-bold font-num text-[#0D6B4E] dark:text-[#4DD0A2]">
              {formatCurrency(totalAmount, sym)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sale-date" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
                তারিখ *
              </label>
              <input
                id="sale-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm font-num text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
              />
            </div>

            <div>
              <label htmlFor="sale-note" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
                নোট (ঐচ্ছিক)
              </label>
              <input
                id="sale-note"
                type="text"
                maxLength={300}
                placeholder="সকাল / বিকালের দুধ"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
              />
            </div>
          </div>

          <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">
            * লেনদেনের প্রকৃত সময় স্বয়ংক্রিয়ভাবে সংরক্ষিত থাকবে।
          </p>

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
              {editingSale ? 'আপডেট করুন' : 'বিক্রি সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      )}
    </ModalSheet>
  );
};
