import React from 'react';
import {
  Info,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  GitBranch,
  Database,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { APP_INFO } from '../config/appInfo';
import type { UpdateCheckResult } from '../services/appUpdate';
import { firebaseConfig } from '../services/firebase';
import { PWAInstallButton } from './PWAInstallButton';

interface InfoViewProps {
  updateResult: UpdateCheckResult | null;
  githubRepo: string;
  onOpenAppUpdate: () => void;
  onOpenSecurity: () => void;
}

export const InfoView: React.FC<InfoViewProps> = ({
  updateResult,
  githubRepo,
  onOpenAppUpdate,
  onOpenSecurity,
}) => {
  const hasUpdate = Boolean(updateResult?.hasUpdate && updateResult.release);

  return (
    <div className="space-y-4 sm:space-y-5 max-w-4xl">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F2540] dark:text-white">
          তথ্য ও About App
        </h1>
        <p className="text-xs sm:text-sm text-[#536E8C] dark:text-[#91ADC9] mt-0.5">
          অ্যাপ ভার্সন, আপডেট, নিরাপত্তা ও Android APK/AAB বিল্ড তথ্য
        </p>
      </div>

      {/* App Identity Hero Card */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0A6ED1] to-[#0B2C5D] text-white p-5 sm:p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <img
            src="/icon.svg"
            alt={APP_INFO.appName}
            className="w-16 h-16 rounded-2xl border-2 border-white/60 bg-white shadow shrink-0"
          />
          <div>
            <h2 className="text-xl font-bold leading-tight">{APP_INFO.appName}</h2>
            <p className="text-sm text-[#FFD644] font-semibold mt-0.5">{APP_INFO.developerName}</p>
            <p className="text-xs text-white/85 mt-1">{APP_INFO.tagline}</p>
          </div>
        </div>

        <div className="rounded-xl bg-white/15 px-4 py-2.5 text-left sm:text-right shrink-0">
          <p className="text-[11px] text-white/80">ডাইনামিক ভার্সন ও বিল্ড</p>
          <p className="text-base font-bold font-num">
            Version {APP_INFO.version}
          </p>
          <p className="text-[11px] text-[#FFD644] font-mono-num">Build #{APP_INFO.buildNumber}</p>
        </div>
      </div>

      {/* App Update Card */}
      <div className="rounded-2xl bg-white dark:bg-[#101F32] border border-[#DCE8F8] dark:border-[#1E3552] p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                hasUpdate
                  ? 'bg-[#FEE2E2] dark:bg-[#3A1919] text-[#DC2626] dark:text-[#FCA5A5]'
                  : 'bg-[#E6F2FF] dark:bg-[#142D4A] text-[#0A6ED1] dark:text-[#60A5FA]'
              }`}
            >
              {hasUpdate ? <Download className="w-5 h-5" /> : <RefreshCw className="w-5 h-5" />}
            </span>
            <div>
              <h3 className="text-base font-bold text-[#0F2540] dark:text-white flex items-center gap-2">
                অ্যাপ আপডেট
                {hasUpdate && (
                  <span className="px-2 py-0.5 rounded-full bg-[#EF4444] text-white text-[11px] font-bold">
                    নতুন {updateResult?.release?.tagName}
                  </span>
                )}
              </h3>
              <p className="text-xs text-[#536E8C] dark:text-[#91ADC9] mt-0.5">
                {hasUpdate
                  ? `নতুন APK Release পাওয়া গেছে (${updateResult?.release?.tagName})। নিরাপদ নিশ্চিতকরণের মাধ্যমে আপডেট করুন।`
                  : githubRepo
                  ? `GitHub Releases রিপোজিটরি: ${githubRepo}`
                  : 'GitHub Releases থেকে নতুন APK যাচাই করতে রিপোজিটরি সংযুক্ত করুন।'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAppUpdate}
            className="min-h-[44px] px-4 rounded-xl bg-[#0A5EC7] hover:bg-[#084EA8] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0"
          >
            {hasUpdate ? 'আপডেট দেখুন' : 'আপডেট যাচাই'}
          </button>
        </div>
      </div>

      {/* Technical Details Grid */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#101F32] border border-[#DCE8F8] dark:border-[#1E3552] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#0A5EC7] dark:text-[#66AEFF]">
            <Database className="w-5 h-5" />
            <h3 className="text-sm font-bold text-[#0F2540] dark:text-white">ক্লাউড ও অফলাইন স্টোরেজ</h3>
          </div>
          <p className="text-xs text-[#536E8C] dark:text-[#91ADC9] leading-relaxed">
            Firebase Authentication ও Cloud Firestore (অফলাইন পারসিস্টেন্সসহ) সক্রিয়।
          </p>
          <p className="text-[11px] font-mono-num text-[#3C5877] dark:text-[#A4BED9]">
            Project: {firebaseConfig.projectId}
          </p>
          <div className="pt-1 flex items-center gap-1.5 text-xs text-[#138A47] dark:text-[#5BE093] font-medium">
            <CheckCircle2 className="w-4 h-4" />
            রিয়েল ডেটা, কোনো ডেমো রেকর্ড নেই
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#101F32] border border-[#DCE8F8] dark:border-[#1E3552] p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-[#138A47] dark:text-[#5BE093]">
            <ShieldCheck className="w-5 h-5" />
            <h3 className="text-sm font-bold text-[#0F2540] dark:text-white">নিরাপত্তা ও গোপনীয়তা</h3>
          </div>
          <p className="text-xs text-[#536E8C] dark:text-[#91ADC9] leading-relaxed">
            প্রতিটি ব্যবহারকারীর হিসাব তার নিজস্ব Google ID-তে সীমাবদ্ধ। অন্য কেউ আপনার ডেটা দেখতে বা পরিবর্তন করতে পারবে না।
          </p>
          <button
            type="button"
            onClick={onOpenSecurity}
            className="text-xs font-semibold text-[#0A5EC7] dark:text-[#66AEFF] hover:underline pt-1"
          >
            বিস্তারিত নিরাপত্তা নীতি দেখুন
          </button>
        </div>
      </div>

      {/* Android APK/AAB & PWA Install Card */}
      <div className="rounded-2xl bg-white dark:bg-[#101F32] border border-[#DCE8F8] dark:border-[#1E3552] p-5 space-y-3">
        <div className="flex items-start gap-3">
          <Smartphone className="w-5 h-5 text-[#0A5EC7] dark:text-[#66AEFF] shrink-0 mt-0.5" />
          <div className="space-y-2 flex-1">
            <h3 className="text-base font-bold text-[#0F2540] dark:text-white">
              Android APK ও AAB বিল্ড (GitHub Actions)
            </h3>
            <p className="text-xs text-[#536E8C] dark:text-[#91ADC9] leading-relaxed">
              সোর্স কোডে Capacitor Android এবং স্বয়ংক্রিয় GitHub Actions ওয়ার্কফ্লো (<code>.github/workflows/android-apk.yml</code>) যুক্ত আছে, যা প্রতি রিলিজে ডাইনামিক Version Name ও Build Number সহ APK এবং AAB উভয়ই তৈরি করে।
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <PWAInstallButton />
              <span className="inline-flex items-center gap-1.5 text-xs text-[#536E8C] dark:text-[#91ADC9]">
                <GitBranch className="w-3.5 h-3.5" />
                Release ট্যাগ: <code>v1.0.1</code> ইত্যাদি
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-[#5A7592] dark:text-[#8DA8C6] pt-1">
        <Info className="w-3.5 h-3.5" />
        <span>
          © {APP_INFO.year} {APP_INFO.developerName} | Version {APP_INFO.version}
        </span>
      </div>
    </div>
  );
};
