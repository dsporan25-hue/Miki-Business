import React from 'react';
import { User, Mail, Store, RefreshCw, LogIn, Settings, Download } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { ModalSheet } from './ModalSheet';
import { formatDisplayDate, formatTimeFromISO } from '../utils/accounting';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ open, onClose, onOpenSettings }) => {
  const {
    user,
    settings,
    customers,
    milkSales,
    expenses,
    syncStatus,
    pendingCount,
    lastSyncedAt,
    isSigningIn,
    signInWithGoogle,
    syncNow,
    exportBackupJson,
  } = useBusiness();

  return (
    <ModalSheet open={open} onClose={onClose} title="আমার প্রোফাইল">
      <div className="space-y-5">
        <div className="flex items-center gap-4 p-4 rounded-2xl bg-[#EEF5FE] dark:bg-[#152840] border border-[#D4E4F7] dark:border-[#243E5E]">
          <div className="w-16 h-16 rounded-full border-2 border-white shadow bg-[#0A5EC7] flex items-center justify-center overflow-hidden shrink-0">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-7 h-7 text-white" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-base font-bold text-[#0F2540] dark:text-[#EAF2FC] truncate">
              {user?.displayName || settings.ownerName || 'লোকাল ব্যবহারকারী'}
            </p>
            <p className="text-xs text-[#4C6888] dark:text-[#98B4D4] flex items-center gap-1.5 mt-0.5 truncate">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{user?.email || 'Google অ্যাকাউন্ট সংযুক্ত নয়'}</span>
            </p>
            <p className="text-xs text-[#0A5EC7] dark:text-[#78B5FF] font-medium flex items-center gap-1.5 mt-1 truncate">
              <Store className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{settings.businessName}</span>
            </p>
          </div>
        </div>

        {/* Account Summary */}
        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl bg-[#F4F8FD] dark:bg-[#0D1A2B] border border-[#E0EAF5] dark:border-[#1E334D] p-3">
            <p className="text-lg font-bold font-num text-[#0A5EC7] dark:text-[#66AEFF]">{customers.length}</p>
            <p className="text-[11px] text-[#56708E] dark:text-[#90ACC8]">মোট গ্রাহক</p>
          </div>
          <div className="rounded-xl bg-[#F4F8FD] dark:bg-[#0D1A2B] border border-[#E0EAF5] dark:border-[#1E334D] p-3">
            <p className="text-lg font-bold font-num text-[#138A47] dark:text-[#5BE093]">{milkSales.length}</p>
            <p className="text-[11px] text-[#56708E] dark:text-[#90ACC8]">দুধ বিক্রি</p>
          </div>
          <div className="rounded-xl bg-[#F4F8FD] dark:bg-[#0D1A2B] border border-[#E0EAF5] dark:border-[#1E334D] p-3">
            <p className="text-lg font-bold font-num text-[#C92A2A] dark:text-[#FF7A7A]">{expenses.length}</p>
            <p className="text-[11px] text-[#56708E] dark:text-[#90ACC8]">বাজার খরচ</p>
          </div>
        </div>

        {user ? (
          <div className="rounded-xl bg-[#F7FAFE] dark:bg-[#0D1A2B] border border-[#E0EAF5] dark:border-[#1E334D] p-3.5 text-xs space-y-1 text-[#3D5672] dark:text-[#A6BEDA]">
            <p>
              ক্লাউড সিঙ্ক অবস্থা: <strong className="text-[#0F2540] dark:text-white">{pendingCount === 0 ? 'সকল তথ্য নিরাপদে সিঙ্ক হয়েছে' : `${pendingCount}টি রেকর্ড সিঙ্ক বাকি`}</strong>
            </p>
            {lastSyncedAt && (
              <p>
                সর্বশেষ সিঙ্ক: {formatDisplayDate(lastSyncedAt.slice(0, 10), settings.dateFormat)}{' '}
                {formatTimeFromISO(lastSyncedAt)}
              </p>
            )}
          </div>
        ) : (
          <div className="rounded-xl bg-[#FFF6E5] dark:bg-[#2E220D] border border-[#F5D69B] dark:border-[#5E4518] p-3.5 text-xs text-[#704A09] dark:text-[#F6CE82] space-y-2.5">
            <p>
              আপনি এখন অফলাইন (লোকাল মোড)-এ আছেন। যেকোনো ফোন থেকে হিসাব ফিরে পেতে Google অ্যাকাউন্ট দিয়ে লগইন করুন।
            </p>
            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => void signInWithGoogle()}
              className="min-h-[44px] w-full rounded-xl bg-[#0A5EC7] hover:bg-[#084EA8] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              {isSigningIn ? 'লগইন হচ্ছে...' : 'Google দিয়ে লগইন করুন'}
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {user && (
            <button
              type="button"
              disabled={syncStatus === 'syncing'}
              onClick={() => void syncNow()}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#0A5EC7] hover:bg-[#084EA8] text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
              এখনই সিঙ্ক করুন
            </button>
          )}
          <button
            type="button"
            onClick={exportBackupJson}
            className="flex-1 min-h-[44px] px-4 rounded-xl border border-[#CBD9EC] dark:border-[#243E5E] text-[#14304F] dark:text-[#DCE8F6] hover:bg-[#F2F7FD] dark:hover:bg-[#192D47] text-sm font-medium flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            ব্যাকআপ (JSON)
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="min-h-[44px] px-4 rounded-xl border border-[#CBD9EC] dark:border-[#243E5E] text-[#14304F] dark:text-[#DCE8F6] hover:bg-[#F2F7FD] dark:hover:bg-[#192D47] text-sm font-medium flex items-center justify-center gap-2"
          >
            <Settings className="w-4 h-4" />
            সেটিংস
          </button>
        </div>
      </div>
    </ModalSheet>
  );
};
