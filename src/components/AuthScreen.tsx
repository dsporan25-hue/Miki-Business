import React, { useState } from 'react';
import { ShieldCheck, WifiOff, ArrowRight, Droplets } from 'lucide-react';
import { useBusiness } from '../context/BusinessContext';
import { PWAInstallButton } from './PWAInstallButton';

export const AuthScreen: React.FC = () => {
  const { signInWithGoogle, enterLocalMode, authError, isSigningIn } = useBusiness();
  const [heroFailed, setHeroFailed] = useState(false);
  const [iconFailed, setIconFailed] = useState(false);

  return (
    <div className="min-h-screen bg-[#F6F8F7] dark:bg-[#0B1210] grid lg:grid-cols-12 items-stretch">
      {/* Left Hero Panel (Desktop Editorial Split) */}
      <div className="hidden lg:flex lg:col-span-7 relative overflow-hidden bg-[#0D4A36]">
        {!heroFailed ? (
          <img
            src="/src/assets/images/dairy_hero_banner_1798550532839.jpg"
            alt="সকালের তাজা দুধ সংগ্রহের দৃশ্য"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-[#0D4A36] flex items-center justify-center">
            <Droplets className="w-28 h-28 text-white/25" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />
        <div className="absolute inset-x-0 bottom-0 p-12 text-white space-y-4">
          <p className="text-sm font-medium text-white/80">Poran Studio · ডেইরি হিসাব সমাধান</p>
          <h1 className="text-4xl xl:text-5xl font-bold leading-tight max-w-xl [text-wrap:balance]">
            আপনার ডেইরি ব্যবসার প্রতিদিনের নিখুঁত হিসাব খাতা
          </h1>
          <p className="text-base text-white/85 max-w-xl leading-relaxed">
            দুধ বিক্রি, কাস্টমার বাকি ও পেমেন্ট, গোখাদ্য ও বাজার খরচ, দৈনিক টার্গেট এবং লাভ-ক্ষতির পূর্ণাঙ্গ রিপোর্ট—সবকিছু ইন্টারনেট ছাড়াও চলবে এবং ক্লাউডে নিরাপদে সংরক্ষিত থাকবে।
          </p>
          <div className="flex items-center gap-4 pt-2 text-xs text-white/75">
            <span>অফলাইন-ফার্স্ট</span>
            <span aria-hidden="true">·</span>
            <span>ক্লাউড ব্যাকআপ</span>
            <span aria-hidden="true">·</span>
            <span>বাংলাদেশি টাকা (৳)</span>
          </div>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="lg:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-14 bg-white dark:bg-[#101916]">
        <div className="max-w-sm w-full mx-auto space-y-8">
          <div className="space-y-4">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-[#0D6B4E] flex items-center justify-center shrink-0">
              {!iconFailed ? (
                <img
                  src="/src/assets/images/milk_app_icon_1798550535670.jpg"
                  alt="Milk Business হিসাব লোগো"
                  referrerPolicy="no-referrer"
                  onError={() => setIconFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Droplets className="w-8 h-8 text-white" />
              )}
            </div>

            <div className="space-y-1.5">
              <h2 className="text-3xl font-bold text-[#111A16] dark:text-[#ECF3F0] tracking-tight">
                Milk Business হিসাব
              </h2>
              <p className="text-sm text-[#4F6158] dark:text-[#9BB0A5] leading-relaxed">
                আপনার Google অ্যাকাউন্ট দিয়ে লগইন করুন যাতে অন্য ফোনেও সহজেই আপনার সব হিসাব ফিরে পান।
              </p>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
            >
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              disabled={isSigningIn}
              className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] active:scale-[0.99] text-white font-semibold text-base flex items-center justify-center gap-3 transition-all disabled:opacity-60"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.28-.96 2.36-2.04 3.09v2.56h3.3c1.93-1.78 3.05-4.4 3.05-7.53 0-.6-.06-1.18-.14-1.75z"
                />
                <path
                  fill="currentColor"
                  fillOpacity="0.88"
                  d="M12.17 22c2.76 0 5.07-.91 6.76-2.47l-3.3-2.56c-.91.61-2.08.97-3.46.97-2.66 0-4.91-1.8-5.71-4.21H3.06v2.64A10.22 10.22 0 0 0 12.17 22z"
                />
                <path
                  fill="currentColor"
                  fillOpacity="0.72"
                  d="M6.46 13.73A6.15 6.15 0 0 1 6.14 12c0-.6.11-1.19.32-1.73V7.63H3.06A10.22 10.22 0 0 0 2 12c0 1.65.4 3.21 1.06 4.37l3.4-2.64z"
                />
                <path
                  fill="currentColor"
                  fillOpacity="0.95"
                  d="M12.17 6.06c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.24 3 14.93 2 12.17 2A10.22 10.22 0 0 0 3.06 7.63l3.4 2.64c.8-2.41 3.05-4.21 5.71-4.21z"
                />
              </svg>
              <span>{isSigningIn ? 'লগইন হচ্ছে...' : 'Google দিয়ে লগইন করুন'}</span>
            </button>

            <button
              type="button"
              onClick={enterLocalMode}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-xl border border-[#CBD5CF] dark:border-[#2A3F36] hover:bg-[#F3F6F4] dark:hover:bg-[#192822] text-[#1D3027] dark:text-[#DDE8E2] font-medium text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>অফলাইন / লোকাল মোডে শুরু করুন</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <div className="pt-2 border-t border-[#E6ECE8] dark:border-[#1E2F28] space-y-3">
            <div className="flex items-start gap-2.5 text-xs text-[#4F6158] dark:text-[#93A89D]">
              <ShieldCheck className="w-4 h-4 text-[#0D6B4E] dark:text-[#4DD0A2] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                প্রতিটি ব্যবহারকারীর ব্যবসার হিসাব আলাদাভাবে সুরক্ষিত থাকে। কোনো পাসওয়ার্ড ছাড়াই আপনার Gmail দিয়ে নিরাপদ লগইন ও ক্লাউড রিস্টোর।
              </p>
            </div>
            <PWAInstallButton />
          </div>

          <p className="text-xs text-[#6B7D73] dark:text-[#7E9488]">
            Developer: Poran Studio · Firebase Cloud Firestore
          </p>
        </div>
      </div>
    </div>
  );
};
