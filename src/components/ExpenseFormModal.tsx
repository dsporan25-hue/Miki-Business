import React, { useEffect, useState } from 'react';
import { ModalSheet } from './ModalSheet';
import { useBusiness } from '../context/BusinessContext';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_UNITS,
  type Expense,
} from '../types/models';
import { calculateExpenseTotal, formatCurrency, getLocalDateString } from '../utils/accounting';

interface ExpenseFormModalProps {
  open: boolean;
  onClose: () => void;
  editingExpense?: Expense | null;
}

export const ExpenseFormModal: React.FC<ExpenseFormModalProps> = ({
  open,
  onClose,
  editingExpense,
}) => {
  const { settings, saveExpense, addCustomExpenseCategory } = useBusiness();
  const sym = settings.currencySymbol || '৳';

  const [productName, setProductName] = useState('');
  const [category, setCategory] = useState('bhushi');
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [showCustomCategory, setShowCustomCategory] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('কেজি');
  const [unitPrice, setUnitPrice] = useState('');
  const [isDirectTotal, setIsDirectTotal] = useState(false);
  const [directTotal, setDirectTotal] = useState('');
  const [date, setDate] = useState(getLocalDateString());
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setShowCustomCategory(false);
    setCustomCategoryInput('');
    if (editingExpense) {
      setProductName(editingExpense.productName);
      setCategory(editingExpense.category);
      setQuantity(String(editingExpense.quantity));
      setUnit(editingExpense.unit);
      setUnitPrice(String(editingExpense.unitPrice || ''));
      setIsDirectTotal(editingExpense.isDirectTotal);
      setDirectTotal(editingExpense.isDirectTotal ? String(editingExpense.totalAmount) : '');
      setDate(editingExpense.date);
      setDescription(editingExpense.description || '');
    } else {
      setProductName('');
      setCategory('bhushi');
      setQuantity('1');
      setUnit('কেজি');
      setUnitPrice('');
      setIsDirectTotal(false);
      setDirectTotal('');
      setDate(getLocalDateString());
      setDescription('');
    }
  }, [open, editingExpense]);

  const totalAmount = calculateExpenseTotal(
    Number(quantity),
    Number(unitPrice),
    isDirectTotal,
    Number(directTotal),
  );

  const allCategories = [
    ...DEFAULT_EXPENSE_CATEGORIES,
    ...settings.customExpenseCategories.map((c) => ({ id: c, label: c, isCustom: true })),
  ];

  const handleAddCategory = () => {
    const label = customCategoryInput.trim();
    if (!label) return;
    if (addCustomExpenseCategory(label)) {
      setCategory(label);
      setCustomCategoryInput('');
      setShowCustomCategory(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) {
      setError('পণ্যের নাম লেখা বাধ্যতামূলক।');
      return;
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('সঠিক পরিমাণ লিখুন।');
      return;
    }
    if (totalAmount <= 0) {
      setError(
        isDirectTotal
          ? 'মোট ক্রয়মূল্য লিখুন।'
          : 'একক মূল্য লিখুন অথবা সরাসরি মোট মূল্য মোড নির্বাচন করুন।',
      );
      return;
    }
    saveExpense({
      id: editingExpense?.id,
      productName,
      category,
      quantity: qty,
      unit,
      unitPrice: isDirectTotal ? 0 : Number(unitPrice) || 0,
      isDirectTotal,
      totalAmount,
      date,
      description,
    });
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingExpense ? 'বাজার খরচ সম্পাদনা' : 'নতুন বাজার খরচ যোগ করুন'}
      subtitle="গোখাদ্য, ভূষি, খৈল, বুট, তেল, ওষুধ বা অন্যান্য খরচ"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="exp-name" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
            পণ্যের নাম *
          </label>
          <input
            id="exp-name"
            type="text"
            maxLength={140}
            required
            placeholder="যেমন: ভূষি, খৈল, বুট"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="exp-cat" className="text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8]">
              ক্যাটাগরি
            </label>
            <button
              type="button"
              onClick={() => setShowCustomCategory((v) => !v)}
              className="text-xs font-medium text-[#0D6B4E] dark:text-[#4DD0A2] hover:underline"
            >
              + কাস্টম ক্যাটাগরি
            </button>
          </div>
          <select
            id="exp-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
          >
            {allCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          {showCustomCategory && (
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                maxLength={60}
                placeholder="নতুন ক্যাটাগরির নাম"
                value={customCategoryInput}
                onChange={(e) => setCustomCategoryInput(e.target.value)}
                className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="min-h-[42px] px-4 rounded-xl bg-[#0D6B4E] text-white text-xs font-semibold whitespace-nowrap"
              >
                যোগ করুন
              </button>
            </div>
          )}
        </div>

        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F0F4F2] dark:bg-[#0E1714]">
          <button
            type="button"
            onClick={() => setIsDirectTotal(false)}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
              !isDirectTotal
                ? 'bg-white dark:bg-[#1A2B24] text-[#111A16] dark:text-[#ECF3F0] shadow-xs'
                : 'text-[#52655B] dark:text-[#8CA397]'
            }`}
          >
            পরিমাণ × একক দাম
          </button>
          <button
            type="button"
            onClick={() => setIsDirectTotal(true)}
            className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
              isDirectTotal
                ? 'bg-white dark:bg-[#1A2B24] text-[#111A16] dark:text-[#ECF3F0] shadow-xs'
                : 'text-[#52655B] dark:text-[#8CA397]'
            }`}
          >
            সরাসরি মোট দাম
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="exp-qty" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
              পরিমাণ *
            </label>
            <input
              id="exp-qty"
              type="number"
              step="0.1"
              min="0.1"
              inputMode="decimal"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-base font-num text-[#111A16] dark:text-[#ECF3F0]"
            />
          </div>

          <div>
            <label htmlFor="exp-unit" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
              একক
            </label>
            <select
              id="exp-unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0]"
            >
              {DEFAULT_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!isDirectTotal ? (
          <div>
            <label htmlFor="exp-unit-price" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
              প্রতি {unit}-এর দাম ({sym}) *
            </label>
            <input
              id="exp-unit-price"
              type="number"
              step="0.5"
              min="0.5"
              inputMode="decimal"
              placeholder="যেমন: 60"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              required
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-base font-num text-[#111A16] dark:text-[#ECF3F0]"
            />
          </div>
        ) : (
          <div>
            <label htmlFor="exp-direct-total" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
              মোট ক্রয়মূল্য ({sym}) *
            </label>
            <input
              id="exp-direct-total"
              type="number"
              step="1"
              min="1"
              inputMode="decimal"
              placeholder="যেমন: 720"
              value={directTotal}
              onChange={(e) => setDirectTotal(e.target.value)}
              required
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-base font-num text-[#111A16] dark:text-[#ECF3F0]"
            />
          </div>
        )}

        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 px-4 py-3 flex items-center justify-between">
          <span className="text-sm font-medium text-rose-800 dark:text-rose-200">মোট খরচ</span>
          <span className="text-2xl font-bold font-num text-rose-700 dark:text-rose-400">
            {formatCurrency(totalAmount, sym)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="exp-date" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
              ক্রয়ের তারিখ *
            </label>
            <input
              id="exp-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm font-num text-[#111A16] dark:text-[#ECF3F0]"
            />
          </div>

          <div>
            <label htmlFor="exp-desc" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
              বিবরণ (ঐচ্ছিক)
            </label>
            <input
              id="exp-desc"
              type="text"
              maxLength={400}
              placeholder="দোকানের নাম বা নোট"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0]"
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
            {editingExpense ? 'আপডেট করুন' : 'খরচ সংরক্ষণ করুন'}
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};
