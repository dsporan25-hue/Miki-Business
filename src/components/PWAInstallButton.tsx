import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ModalSheet } from './ModalSheet';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white font-semibold transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-3 text-xs' : 'px-4 text-sm w-full sm:w-auto'
        }`}
      >
        <Download className="w-4 h-4" />
        অ্যাপ ইনস্টল করুন
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-2 min-h-[44px] rounded-xl border border-[#CBD5CF] dark:border-[#2B4037] text-[#1D3027] dark:text-[#DCE8E2] hover:bg-[#EEF2EF] dark:hover:bg-[#1B2B25] font-medium transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-3 text-xs' : 'px-4 text-sm w-full sm:w-auto'
        }`}
      >
        <Smartphone className="w-4 h-4" />
        {isIOS ? 'iPhone-এ ইনস্টল করুন' : 'মোবাইলে ইনস্টল করুন'}
      </button>

      <ModalSheet
        open={showGuide}
        onClose={() => setShowGuide(false)}
        title="ফোনে অ্যাপ ইনস্টল করুন"
        subtitle="Milk Business হিসাব — হোম স্ক্রিন থেকে দ্রুত খুলুন"
        maxWidthClass="max-w-sm"
      >
        <div className="space-y-4 text-sm text-[#2E3F37] dark:text-[#C5D5CD] leading-relaxed">
          {isIOS ? (
            <ol className="space-y-2 list-decimal list-inside">
              <li>Safari ব্রাউজারের নিচে <strong>Share</strong> আইকনে ট্যাপ করুন।</li>
              <li>নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।</li>
              <li>উপরে <strong>Add</strong> বোতামে ট্যাপ করলেই অ্যাপ ইনস্টল হবে।</li>
            </ol>
          ) : (
            <ol className="space-y-2 list-decimal list-inside">
              <li>Android Chrome-এ উপরের ডানদিকে <strong>⋮ মেনু</strong> আইকনে ট্যাপ করুন।</li>
              <li><strong>Add to Home screen</strong> অথবা <strong>Install app</strong> নির্বাচন করুন।</li>
              <li>এছাড়া GitHub Actions থেকে সরাসরি Android APK বিল্ড করে ইনস্টল করতে পারবেন।</li>
            </ol>
          )}
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="w-full min-h-[44px] rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white font-semibold"
          >
            বুঝেছি
          </button>
        </div>
      </ModalSheet>
    </>
  );
};
