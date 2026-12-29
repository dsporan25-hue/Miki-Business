import React, { useEffect, useState } from 'react';
import { ModalSheet } from './ModalSheet';
import { useBusiness } from '../context/BusinessContext';
import type { Customer } from '../types/models';

interface CustomerFormModalProps {
  open: boolean;
  onClose: () => void;
  editingCustomer?: Customer | null;
  onSaved?: (customer: Customer) => void;
}

export const CustomerFormModal: React.FC<CustomerFormModalProps> = ({
  open,
  onClose,
  editingCustomer,
  onSaved,
}) => {
  const { saveCustomer } = useBusiness();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    setName(editingCustomer?.name || '');
    setPhone(editingCustomer?.phone || '');
    setAddress(editingCustomer?.address || '');
    setNotes(editingCustomer?.notes || '');
  }, [open, editingCustomer]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('কাস্টমারের নাম লেখা বাধ্যতামূলক।');
      return;
    }
    const saved = saveCustomer({
      id: editingCustomer?.id,
      name,
      phone,
      address,
      notes,
    });
    onSaved?.(saved);
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingCustomer ? 'কাস্টমারের তথ্য সম্পাদনা' : 'নতুন কাস্টমার নিবন্ধন'}
      subtitle="প্রতিটি কাস্টমারের জন্য আলাদা হিসাব ও লেনদেন ইতিহাস সংরক্ষিত হবে"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="cust-name" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
            কাস্টমারের নাম *
          </label>
          <input
            id="cust-name"
            type="text"
            maxLength={120}
            required
            placeholder="যেমন: রহিম মিয়া"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
          />
        </div>

        <div>
          <label htmlFor="cust-phone" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
            মোবাইল নম্বর (ঐচ্ছিক)
          </label>
          <input
            id="cust-phone"
            type="tel"
            maxLength={40}
            placeholder="01XXXXXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm font-num text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
          />
        </div>

        <div>
          <label htmlFor="cust-address" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
            ঠিকানা (ঐচ্ছিক)
          </label>
          <input
            id="cust-address"
            type="text"
            maxLength={240}
            placeholder="গ্রাম / পাড়া / বাড়ির নাম"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
          />
        </div>

        <div>
          <label htmlFor="cust-notes" className="block text-sm font-medium text-[#2A3932] dark:text-[#D1DFD8] mb-1.5">
            অতিরিক্ত নোট (ঐচ্ছিক)
          </label>
          <textarea
            id="cust-notes"
            maxLength={500}
            rows={2}
            placeholder="যেকোনো দরকারি তথ্য"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0] focus:outline-none focus:ring-2 focus:ring-[#0D6B4E]"
          />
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
            {editingCustomer ? 'আপডেট করুন' : 'কাস্টমার সংরক্ষণ করুন'}
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};
