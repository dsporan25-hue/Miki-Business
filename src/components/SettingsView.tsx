import React, { useRef, useState } from 'react';
import {
  Minus,
  Plus,
  RefreshCw,
  Download,
  Upload,
  Sun,
  Moon,
  LogOut,
  Smartphone,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import type { DateFormatOption } from '../types/models';
import { formatCurrency, formatLiters, formatTimeFromISO, formatDisplayDate } from '../utils/accounting';
import { ConfirmDialog } from './ConfirmDialog';
import { PWAInstallButton } from './PWAInstallButton';
import { firebaseConfig } from '../services/firebase';
import { APP_INFO } from '../config/appInfo';

export const SettingsView: React.FC = () => {
  const {
    user,
    settings,
    syncStatus,
    pendingCount,
    lastSyncedAt,
    syncError,
    isSigningIn,
    updateSettings,
    showToast,
    syncNow,
    signInWithGoogle,
    signOut,
    exportBackupJson,
    importBackupJson,
  } = useBusiness();

  const [businessName, setBusinessName] = useState(settings.businessName);
  const [ownerName, setOwnerName] = useState(settings.ownerName);
  const [milkPrice, setMilkPrice] = useState(String(settings.defaultMilkPrice));
  const [revTarget, setRevTarget] = useState(String(settings.dailyRevenueTarget));
  const [litersTarget, setLitersTarget] = useState(String(settings.dailyLitersTarget));
  const [dateFormat, setDateFormat] = useState<DateFormatOption>(settings.dateFormat);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [pendingRestoreJson, setPendingRestoreJson] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sym = settings.currencySymbol || '৳';

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(milkPrice);
    const revNum = Number(revTarget);
    const ltrNum = Number(litersTarget);

    if (!businessName.trim()) {
      showToast('ব্যবসার নাম লিখুন', 'error');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      showToast('সঠিক দুধের দাম লিখুন', 'error');
      return;
    }
    if (!Number.isFinite(revNum) || revNum < 0 || !Number.isFinite(ltrNum) || ltrNum < 0) {
      showToast('সঠিক টার্গেট সংখ্যা লিখুন', 'error');
      return;
    }

    updateSettings({
      businessName: businessName.trim().slice(0, 120),
      ownerName: ownerName.trim().slice(0, 120),
      defaultMilkPrice: Math.round(priceNum * 100) / 100,
      dailyRevenueTarget: Math.round(revNum),
      dailyLitersTarget: Math.round(ltrNum * 100) / 100,
      dateFormat,
    });
    showToast('সেটিংস সংরক্ষণ করা হয়েছে');
  };

  const adjustRevenueTarget = (delta: number) => {
    const next = Math.max(0, (Number(revTarget) || 0) + delta);
    setRevTarget(String(next));
  };

  const adjustLitersTarget = (delta: number) => {
    const next = Math.max(0, (Number(litersTarget) || 0) + delta);
    setLitersTarget(String(next));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingRestoreJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-[#111A16] dark:text-[#ECF3F0]">সেটিংস</h1>
        <p className="text-xs sm:text-sm text-[#5A6D63] dark:text-[#8CA397] mt-0.5">
          দুধের দর, দৈনিক টার্গেট, থিম, ব্যাকআপ ও অ্যাকাউন্ট পরিচালনা
        </p>
      </div>

      {/* Main Editable Settings Form */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-5 sm:p-6 space-y-6"
      >
        {/* Milk Price Settings */}
        <div className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-[#111A16] dark:text-[#ECF3F0]">
              দুধের ডিফল্ট দর
            </h2>
            <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">
              নতুন বিক্রিতে এই দাম বসবে। পুরাতন বিক্রির দাম অপরিবর্তিত থাকবে।
            </p>
          </div>
          <div className="max-w-xs">
            <label htmlFor="set-price" className="block text-xs font-medium text-[#35463E] dark:text-[#B8C9C0] mb-1">
              প্রতি লিটারের দাম ({sym})
            </label>
            <input
              id="set-price"
              type="number"
              step="0.5"
              min="1"
              inputMode="decimal"
              value={milkPrice}
              onChange={(e) => setMilkPrice(e.target.value)}
              className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-lg font-bold font-num text-[#111A16] dark:text-[#ECF3F0]"
            />
          </div>
        </div>

        {/* Daily Targets with +/- Controls */}
        <div className="space-y-4 pt-5 border-t border-[#EDF2EF] dark:border-[#1E3028]">
          <div>
            <h2 className="text-base font-bold text-[#111A16] dark:text-[#ECF3F0]">
              দৈনিক বিক্রির টার্গেট
            </h2>
            <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">
              প্লাস/মাইনাস বোতাম অথবা সরাসরি সংখ্যা লিখে টার্গেট পরিবর্তন করুন।
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="set-rev-target" className="block text-xs font-medium text-[#35463E] dark:text-[#B8C9C0]">
                দৈনিক টাকার টার্গেট ({sym})
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustRevenueTarget(-500)}
                  aria-label="টাকার টার্গেট ৫০০ কমান"
                  className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-xl border border-[#CBD5CF] dark:border-[#243830] hover:bg-[#F1F5F3] dark:hover:bg-[#1A2B24] shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  id="set-rev-target"
                  type="number"
                  step="100"
                  min="0"
                  inputMode="numeric"
                  value={revTarget}
                  onChange={(e) => setRevTarget(e.target.value)}
                  className="w-full min-h-[46px] px-3 text-center rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-base font-bold font-num text-[#111A16] dark:text-[#ECF3F0]"
                />
                <button
                  type="button"
                  onClick={() => adjustRevenueTarget(500)}
                  aria-label="টাকার টার্গেট ৫০০ বাড়ান"
                  className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-xl border border-[#CBD5CF] dark:border-[#243830] hover:bg-[#F1F5F3] dark:hover:bg-[#1A2B24] shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-[#64776D] dark:text-[#869C91]">
                বর্তমান: {formatCurrency(Number(revTarget) || 0, sym)}
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="set-ltr-target" className="block text-xs font-medium text-[#35463E] dark:text-[#B8C9C0]">
                দৈনিক দুধের টার্গেট (লিটার)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustLitersTarget(-5)}
                  aria-label="লিটারের টার্গেট ৫ কমান"
                  className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-xl border border-[#CBD5CF] dark:border-[#243830] hover:bg-[#F1F5F3] dark:hover:bg-[#1A2B24] shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  id="set-ltr-target"
                  type="number"
                  step="1"
                  min="0"
                  inputMode="numeric"
                  value={litersTarget}
                  onChange={(e) => setLitersTarget(e.target.value)}
                  className="w-full min-h-[46px] px-3 text-center rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-base font-bold font-num text-[#111A16] dark:text-[#ECF3F0]"
                />
                <button
                  type="button"
                  onClick={() => adjustLitersTarget(5)}
                  aria-label="লিটারের টার্গেট ৫ বাড়ান"
                  className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-xl border border-[#CBD5CF] dark:border-[#243830] hover:bg-[#F1F5F3] dark:hover:bg-[#1A2B24] shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[11px] text-[#64776D] dark:text-[#869C91]">
                বর্তমান: {formatLiters(Number(litersTarget) || 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Business Details & Date Format */}
        <div className="space-y-4 pt-5 border-t border-[#EDF2EF] dark:border-[#1E3028]">
          <h2 className="text-base font-bold text-[#111A16] dark:text-[#ECF3F0]">
            ব্যবসার তথ্য ও তারিখ ফরম্যাট
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-biz-name" className="block text-xs font-medium text-[#35463E] dark:text-[#B8C9C0] mb-1">
                ব্যবসা / খামারের নাম
              </label>
              <input
                id="set-biz-name"
                type="text"
                maxLength={120}
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0]"
              />
            </div>

            <div>
              <label htmlFor="set-owner-name" className="block text-xs font-medium text-[#35463E] dark:text-[#B8C9C0] mb-1">
                মালিকের নাম
              </label>
              <input
                id="set-owner-name"
                type="text"
                maxLength={120}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="আপনার নাম"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0]"
              />
            </div>

            <div>
              <label htmlFor="set-date-fmt" className="block text-xs font-medium text-[#35463E] dark:text-[#B8C9C0] mb-1">
                তারিখের ফরম্যাট
              </label>
              <select
                id="set-date-fmt"
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value as DateFormatOption)}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#CFD9D3] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0]"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY (29/12/2026)</option>
                <option value="DD MMM YYYY">বাংলা মাস (29 ডিসে 2026)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (2026-12-29)</option>
              </select>
            </div>

            <div>
              <p className="text-xs font-medium text-[#35463E] dark:text-[#B8C9C0] mb-1">
                থিম নির্বাচন (Light / Dark)
              </p>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F0F4F2] dark:bg-[#0E1714]">
                <button
                  type="button"
                  onClick={() => updateSettings({ theme: 'light' })}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    settings.theme === 'light'
                      ? 'bg-white text-[#111A16] shadow-xs'
                      : 'text-[#52655B] dark:text-[#8CA397]'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  লাইট
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ theme: 'dark' })}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    settings.theme === 'dark'
                      ? 'bg-[#1A2B24] text-[#ECF3F0] shadow-xs'
                      : 'text-[#52655B] dark:text-[#8CA397]'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  ডার্ক
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white text-sm font-semibold"
          >
            <Check className="w-4 h-4" />
            পরিবর্তন সংরক্ষণ করুন
          </button>
        </div>
      </form>

      {/* Account & Cloud Synchronization */}
      <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111A16] dark:text-[#ECF3F0]">
              অ্যাকাউন্ট ও ক্লাউড ব্যাকআপ
            </h2>
            <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">
              Firebase প্রজেক্ট: <span className="font-mono-num">{firebaseConfig.projectId}</span>
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => void syncNow()}
              disabled={syncStatus === 'syncing'}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white text-xs font-semibold disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
              {syncStatus === 'syncing' ? 'সিঙ্ক হচ্ছে...' : 'এখনই সিঙ্ক করুন'}
            </button>
          )}
        </div>

        {user ? (
          <div className="rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#E2E8E4] dark:border-[#1F3029] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-bold text-[#111A16] dark:text-[#ECF3F0] truncate">
                {user.displayName}
              </p>
              <p className="text-xs text-[#5A6D63] dark:text-[#8CA397] truncate">{user.email}</p>
              <p className="text-xs text-[#52655B] dark:text-[#9BB0A5] pt-1">
                বাকি সিঙ্ক: <strong className="font-num">{pendingCount}</strong>টি
                {lastSyncedAt && (
                  <>
                    {' · '}সর্বশেষ সিঙ্ক: {formatDisplayDate(lastSyncedAt.slice(0, 10), settings.dateFormat)} {formatTimeFromISO(lastSyncedAt)}
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              লগআউট
            </button>
          </div>
        ) : (
          <div className="rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#E2E8E4] dark:border-[#1F3029] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#111A16] dark:text-[#ECF3F0]">
                অফলাইন (লোকাল মোড) সক্রিয়
              </p>
              <p className="text-xs text-[#5A6D63] dark:text-[#8CA397] leading-relaxed">
                বর্তমানে সব ডেটা এই ফোনের ব্রাউজারে সংরক্ষিত হচ্ছে। ক্লাউড ব্যাকআপ ও অন্য ফোনে ডেটা ফিরে পেতে Google দিয়ে লগইন করুন।
              </p>
            </div>
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={isSigningIn}
              className="min-h-[44px] px-4 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {isSigningIn ? 'লগইন হচ্ছে...' : 'Google লগইন করুন'}
            </button>
          </div>
        )}

        {syncError && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{syncError}</p>
        )}

        {/* Export / Restore Backup */}
        <div className="pt-4 border-t border-[#EDF2EF] dark:border-[#1E3028] flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={exportBackupJson}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-[#CBD5CF] dark:border-[#243830] text-sm font-medium text-[#1D3027] dark:text-[#DCE8E2] hover:bg-[#F1F5F3] dark:hover:bg-[#1B2B25]"
          >
            <Download className="w-4 h-4" />
            ব্যাকআপ ডাউনলোড (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-[#CBD5CF] dark:border-[#243830] text-sm font-medium text-[#1D3027] dark:text-[#DCE8E2] hover:bg-[#F1F5F3] dark:hover:bg-[#1B2B25]"
          >
            <Upload className="w-4 h-4" />
            ব্যাকআপ রিস্টোর করুন
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {/* Android Install & Build Info */}
      <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-5 sm:p-6 space-y-3">
        <div className="flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-[#0D6B4E] dark:text-[#4DD0A2] shrink-0 mt-0.5" />
          <div className="space-y-2 flex-1">
            <h2 className="text-base font-bold text-[#111A16] dark:text-[#ECF3F0]">
              Android অ্যাপ ইনস্টল ও APK বিল্ড
            </h2>
            <p className="text-xs text-[#5A6D63] dark:text-[#8CA397] leading-relaxed">
              এই অ্যাপটি অফলাইন-ফার্স্ট PWA হিসেবে সরাসরি Android হোম স্ক্রিনে ইনস্টল করা যাবে। এছাড়া সোর্স কোডের সাথে Capacitor Android ও GitHub Actions APK বিল্ড কনফিগারেশন (<code>.github/workflows/android-apk.yml</code>) যুক্ত করা হয়েছে।
            </p>
            <div className="pt-1">
              <PWAInstallButton />
            </div>
          </div>
        </div>
        <div className="pt-3 border-t border-[#EDF2EF] dark:border-[#1E3028] flex items-center gap-2 text-xs text-[#5A6D63] dark:text-[#8CA397]">
          <ShieldCheck className="w-4 h-4 text-[#0D6B4E] dark:text-[#4DD0A2] shrink-0" />
          <span>Developer: {APP_INFO.developerName} · মুদ্রা: {sym} (BDT) · Version {APP_INFO.version} (Build {APP_INFO.buildNumber})</span>
        </div>
      </div>

      <ConfirmDialog
        open={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={() => void signOut()}
        title="লগআউট করবেন?"
        description={
          pendingCount > 0
            ? `আপনার ${pendingCount}টি রেকর্ড এখনো ক্লাউডে সিঙ্ক হয়নি। সেগুলো এই ডিভাইসে সংরক্ষিত থাকবে। তবুও লগআউট করতে চান?`
            : 'লগআউট করলে পুনরায় Google দিয়ে লগইন করে আপনার সব হিসাব ফিরে পাবেন।'
        }
        confirmLabel="হ্যাঁ, লগআউট করুন"
      />

      <ConfirmDialog
        open={Boolean(pendingRestoreJson)}
        onClose={() => setPendingRestoreJson(null)}
        onConfirm={() => {
          if (pendingRestoreJson) {
            importBackupJson(pendingRestoreJson);
          }
        }}
        title="ব্যাকআপ রিস্টোর করবেন?"
        description="নির্বাচিত JSON ফাইলের ডেটা দিয়ে বর্তমান লোকাল ডেটা প্রতিস্থাপন করা হবে। আপনি কি নিশ্চিত?"
        confirmLabel="রিস্টোর করুন"
        destructive={false}
      />
    </div>
  );
};
