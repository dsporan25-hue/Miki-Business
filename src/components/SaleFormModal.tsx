import React, { useEffect, useState } from 'react';
import { Banknote, Clock3, CheckCircle2 } from 'lucide-react';
import { ModalSheet } from './ModalSheet';
import { useBusiness } from '../context/BusinessContext';
import type { MilkSale, SalePaymentMethod } from '../types/models';
import {
  calculateSaleTotal,
  formatCurrency,
  getLocalDateString,
  resolveSalePaymentBreakdown,
} from '../utils/accounting';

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
  const [paymentMethod, setPaymentMethod] = useState<SalePaymentMethod>('cash');
  const [amountReceivedNow, setAmountReceivedNow] = useState('0');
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
      const mode: SalePaymentMethod = editingSale.paymentMethod || 'due';
      setPaymentMethod(mode);
      setAmountReceivedNow(
        mode === 'cash'
          ? String(editingSale.totalAmount)
          : String(editingSale.paidAmount ?? 0),
      );
      setDate(editingSale.date);
      setNote(editingSale.note || '');
    } else {
      setCustomerId(defaultCustomerId || customers[0]?.id || '');
      setQuantity('');
      setPricePerLiter(String(settings.defaultMilkPrice));
      setPaymentMethod('cash');
      setAmountReceivedNow('0');
      setDate(getLocalDateString());
      setNote('');
    }
  }, [open, editingSale, defaultCustomerId, customers, settings.defaultMilkPrice]);

  const totalAmount = calculateSaleTotal(Number(quantity), Number(pricePerLiter));
  const receivedNumeric =
    paymentMethod === 'cash'
      ? totalAmount
      : amountReceivedNow.trim() === ''
      ? 0
      : Number(amountReceivedNow);

  const breakdown = resolveSalePaymentBreakdown(totalAmount, paymentMethod, receivedNumeric);

  const handleSelectMethod = (method: SalePaymentMethod) => {
    setError('');
    setPaymentMethod(method);
    if (method === 'due' && Number(amountReceivedNow) > totalAmount) {
      setAmountReceivedNow('0');
    }
  };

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
    if (paymentMethod === 'due') {
      const parsedReceived = amountReceivedNow.trim() === '' ? 0 : Number(amountReceivedNow);
      if (!Number.isFinite(parsedReceived)) {
        setError('সঠিক জমার পরিমাণ লিখুন।');
        return;
      }
      const check = resolveSalePaymentBreakdown(totalAmount, 'due', parsedReceived);
      if (!check.valid) {
        setError(check.error || 'সঠিক জমার পরিমাণ লিখুন।');
        return;
      }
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
      paymentMethod,
      amountReceivedNow: paymentMethod === 'cash' ? totalAmount : receivedNumeric,
      date,
      note,
    });
    if (!saved) {
      setError('দুধ বিক্রি সংরক্ষণ করা যায়নি। তথ্য যাচাই করে আবার চেষ্টা করুন।');
      return;
    }
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingSale ? 'দুধ বিক্রি সম্পাদনা' : 'নতুন দুধ বিক্রি যোগ করুন'}
      subtitle="মোট বিল = পরিমাণ × প্রতি লিটারের দাম"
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
            className="min-h-[46px] px-5 rounded-xl bg-[#0A6ED1] hover:bg-[#0858A8] text-white text-sm font-semibold"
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
            <label htmlFor="sale-customer" className="block text-sm font-medium text-[#1D3552] dark:text-[#D1DFEE] mb-1.5">
              কাস্টমার নির্বাচন করুন *
            </label>
            <select
              id="sale-customer"
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F4F8FD] dark:bg-[#0B192B] border border-[#CBDCF0] dark:border-[#243E5E] text-sm text-[#10253F] dark:text-[#EAF2FC] focus:outline-none focus:ring-2 focus:ring-[#0A6ED1]"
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
              <label htmlFor="sale-qty" className="block text-sm font-medium text-[#1D3552] dark:text-[#D1DFEE] mb-1.5">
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
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F4F8FD] dark:bg-[#0B192B] border border-[#CBDCF0] dark:border-[#243E5E] text-base font-num text-[#10253F] dark:text-[#EAF2FC] focus:outline-none focus:ring-2 focus:ring-[#0A6ED1]"
              />
            </div>

            <div>
              <label htmlFor="sale-price" className="block text-sm font-medium text-[#1D3552] dark:text-[#D1DFEE] mb-1.5">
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
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F4F8FD] dark:bg-[#0B192B] border border-[#CBDCF0] dark:border-[#243E5E] text-base font-num text-[#10253F] dark:text-[#EAF2FC] focus:outline-none focus:ring-2 focus:ring-[#0A6ED1]"
              />
            </div>
          </div>

          {/* Total Bill Summary */}
          <div className="rounded-xl bg-[#EAF4FF] dark:bg-[#122944] border border-[#C2DDFB] dark:border-[#21456E] px-4 py-3 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#133D6E] dark:text-[#B5D6FA]">
              মোট বিল
            </span>
            <span className="text-2xl font-extrabold font-num text-[#0A5EC7] dark:text-[#6EB5FF]">
              {formatCurrency(totalAmount, sym)}
            </span>
          </div>

          {/* Payment Method Selection: Cash vs Due */}
          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-[#1D3552] dark:text-[#D1DFEE]">
              পেমেন্টের ধরন *
            </p>
            <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="পেমেন্টের ধরন">
              <button
                type="button"
                role="radio"
                aria-checked={paymentMethod === 'cash'}
                onClick={() => handleSelectMethod('cash')}
                className={`min-h-[48px] px-3 rounded-xl border-2 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                  paymentMethod === 'cash'
                    ? 'bg-[#E9F8EE] dark:bg-[#113122] border-[#139445] text-[#0D6E33] dark:text-[#5BE093]'
                    : 'bg-[#F4F8FD] dark:bg-[#0B192B] border-[#CBDCF0] dark:border-[#243E5E] text-[#4C6785] dark:text-[#96B2D0]'
                }`}
              >
                <Banknote className="w-4 h-4 shrink-0" />
                নগদ (Cash)
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={paymentMethod === 'due'}
                onClick={() => handleSelectMethod('due')}
                className={`min-h-[48px] px-3 rounded-xl border-2 text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
                  paymentMethod === 'due'
                    ? 'bg-[#FFF4E0] dark:bg-[#33240E] border-[#EA7A00] text-[#B85900] dark:text-[#FBBF24]'
                    : 'bg-[#F4F8FD] dark:bg-[#0B192B] border-[#CBDCF0] dark:border-[#243E5E] text-[#4C6785] dark:text-[#96B2D0]'
                }`}
              >
                <Clock3 className="w-4 h-4 shrink-0" />
                বাকি (Due)
              </button>
            </div>

            {paymentMethod === 'cash' ? (
              <div className="rounded-xl bg-[#E9F8EE] dark:bg-[#102A1D] border border-[#B5E5C6] dark:border-[#1E5238] px-3.5 py-2.5 flex items-center justify-between text-xs sm:text-sm">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#0E6E35] dark:text-[#6EE7A0]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  পরিশোধিত (Paid)
                </span>
                <span className="font-num font-bold text-[#0E6E35] dark:text-[#6EE7A0]">
                  জমা: {formatCurrency(totalAmount, sym)} · বাকি: {formatCurrency(0, sym)}
                </span>
              </div>
            ) : (
              <div className="rounded-xl bg-[#FFF7E8] dark:bg-[#2B1F0D] border border-[#F5D293] dark:border-[#5D4319] p-3.5 space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="sale-paid-now"
                      className="text-xs sm:text-sm font-semibold text-[#6E3E05] dark:text-[#FCD34D]"
                    >
                      এখন জমা টাকা ({sym})
                    </label>
                    <button
                      type="button"
                      onClick={() => setAmountReceivedNow('0')}
                      className="text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24] hover:underline"
                    >
                      সম্পূর্ণ বাকি (0)
                    </button>
                  </div>
                  <input
                    id="sale-paid-now"
                    type="number"
                    step="1"
                    min="0"
                    max={totalAmount > 0 ? totalAmount : undefined}
                    inputMode="decimal"
                    placeholder="0"
                    value={amountReceivedNow}
                    onChange={(e) => setAmountReceivedNow(e.target.value)}
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-white dark:bg-[#171108] border border-[#EAC172] dark:border-[#6E501C] text-base font-bold font-num text-[#10253F] dark:text-[#FEF3C7] focus:outline-none focus:ring-2 focus:ring-[#EA7A00]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                  <div className="rounded-lg bg-white/75 dark:bg-[#1F170B] px-2 py-1.5">
                    <p className="text-[10px] text-[#7A5218] dark:text-[#E5C17A]">মোট বিল</p>
                    <p className="font-bold font-num text-[#10253F] dark:text-white">
                      {formatCurrency(totalAmount, sym)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white/75 dark:bg-[#1F170B] px-2 py-1.5">
                    <p className="text-[10px] text-[#7A5218] dark:text-[#E5C17A]">এখন জমা</p>
                    <p className="font-bold font-num text-[#0E8A38] dark:text-[#5BE093]">
                      {formatCurrency(breakdown.valid ? breakdown.paidAmount : 0, sym)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-white/75 dark:bg-[#1F170B] px-2 py-1.5">
                    <p className="text-[10px] text-[#7A5218] dark:text-[#E5C17A]">বাকি থাকবে</p>
                    <p className="font-bold font-num text-[#C05600] dark:text-[#FBBF24]">
                      {formatCurrency(breakdown.valid ? breakdown.dueAmount : totalAmount, sym)}
                    </p>
                  </div>
                </div>

                {!breakdown.valid && breakdown.error && (
                  <p className="text-xs font-medium text-[#C92A2A] dark:text-[#FCA5A5]">
                    {breakdown.error}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="sale-date" className="block text-sm font-medium text-[#1D3552] dark:text-[#D1DFEE] mb-1.5">
                তারিখ *
              </label>
              <input
                id="sale-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F4F8FD] dark:bg-[#0B192B] border border-[#CBDCF0] dark:border-[#243E5E] text-sm font-num text-[#10253F] dark:text-[#EAF2FC] focus:outline-none focus:ring-2 focus:ring-[#0A6ED1]"
              />
            </div>

            <div>
              <label htmlFor="sale-note" className="block text-sm font-medium text-[#1D3552] dark:text-[#D1DFEE] mb-1.5">
                নোট (ঐচ্ছিক)
              </label>
              <input
                id="sale-note"
                type="text"
                maxLength={300}
                placeholder="সকাল / বিকালের দুধ"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F4F8FD] dark:bg-[#0B192B] border border-[#CBDCF0] dark:border-[#243E5E] text-sm text-[#10253F] dark:text-[#EAF2FC] focus:outline-none focus:ring-2 focus:ring-[#0A6ED1]"
              />
            </div>
          </div>

          <p className="text-xs text-[#54708F] dark:text-[#8CA8C6]">
            * লেনদেনের প্রকৃত সময় স্বয়ংক্রিয়ভাবে সংরক্ষিত থাকবে এবং Cash Collected-এ শুধু বাস্তবে পাওয়া টাকা যোগ হবে।
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] px-4 rounded-xl border border-[#CBDCF0] dark:border-[#243E5E] text-sm font-medium text-[#1D3552] dark:text-[#D1DFEE]"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="min-h-[46px] px-6 rounded-xl bg-[#0A6ED1] hover:bg-[#0858A8] text-white text-sm font-semibold"
            >
              {editingSale ? 'আপডেট করুন' : 'বিক্রি সংরক্ষণ করুন'}
            </button>
          </div>
        </form>
      )}
    </ModalSheet>
  );
};
