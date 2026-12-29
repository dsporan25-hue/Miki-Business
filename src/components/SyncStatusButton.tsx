import React from 'react';
import { Cloud, CloudOff, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';

export const SyncStatusButton: React.FC<{ compactOnHeader?: boolean }> = ({
  compactOnHeader = false,
}) => {
  const { user, syncStatus, pendingCount, isOnline, syncNow } = useBusiness();

  let label = 'অফলাইন';
  let icon = <CloudOff className="w-3.5 h-3.5 shrink-0" />;
  let tone = compactOnHeader
    ? 'text-white/95 bg-white/15 hover:bg-white/25'
    : 'text-[#526C8A] dark:text-[#9BB4CF] hover:bg-[#EDF3FA] dark:hover:bg-[#1A2D45]';

  if (!user) {
    label = isOnline ? 'লোকাল মোড' : 'অফলাইন';
    icon = <CloudOff className="w-3.5 h-3.5 shrink-0" />;
  } else if (syncStatus === 'syncing') {
    label = 'সিঙ্ক হচ্ছে...';
    icon = <RefreshCw className="w-3.5 h-3.5 shrink-0 animate-spin" />;
    if (!compactOnHeader) tone = 'text-[#0A5EC7] dark:text-[#66AEFF]';
  } else if (syncStatus === 'failed') {
    label = 'সিঙ্ক ব্যর্থ';
    icon = <AlertCircle className="w-3.5 h-3.5 shrink-0" />;
    tone = compactOnHeader
      ? 'text-[#FEE2E2] bg-[#B91C1C]/70 hover:bg-[#B91C1C]/90'
      : 'text-rose-600 dark:text-rose-400';
  } else if (!isOnline) {
    label = pendingCount > 0 ? `অফলাইন · ${pendingCount}টি বাকি` : 'অফলাইন';
    icon = <CloudOff className="w-3.5 h-3.5 shrink-0" />;
    tone = compactOnHeader
      ? 'text-[#FEF3C7] bg-[#B45309]/70 hover:bg-[#B45309]/90'
      : 'text-amber-700 dark:text-amber-400';
  } else if (pendingCount > 0 || syncStatus === 'pending') {
    label = `সিঙ্ক বাকি (${pendingCount})`;
    icon = <Cloud className="w-3.5 h-3.5 shrink-0" />;
    tone = compactOnHeader
      ? 'text-[#FEF3C7] bg-[#B45309]/70 hover:bg-[#B45309]/90'
      : 'text-amber-700 dark:text-amber-400';
  } else if (syncStatus === 'synced') {
    label = 'সিঙ্ক সম্পন্ন';
    icon = <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />;
    tone = compactOnHeader
      ? 'text-[#DCFCE7] bg-[#15803D]/60 hover:bg-[#15803D]/80'
      : 'text-[#138A47] dark:text-[#5BE093]';
  }

  return (
    <button
      type="button"
      onClick={() => void syncNow()}
      disabled={!user || syncStatus === 'syncing'}
      title={user ? 'ক্লাউডে সিঙ্ক করতে ট্যাপ করুন' : 'ক্লাউড সিঙ্কের জন্য Google লগইন করুন'}
      className={`inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-90 ${tone}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
};
