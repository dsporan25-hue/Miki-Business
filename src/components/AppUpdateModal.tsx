import React, { useState } from 'react';
import {
  RefreshCw,
  Download,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  ShieldAlert,
  GitBranch,
} from 'lucide-react';
import { ModalSheet } from './ModalSheet';
import { APP_INFO, sanitizeGithubRepo, setConfiguredGithubRepo } from '../config/appInfo';
import type { UpdateCheckResult } from '../services/appUpdate';
import { formatFileSize } from '../utils/semver';

interface AppUpdateModalProps {
  open: boolean;
  onClose: () => void;
  githubRepo: string;
  onSaveGithubRepo: (repo: string) => void;
  updateResult: UpdateCheckResult | null;
  isChecking: boolean;
  onCheckUpdate: (repoOverride?: string) => Promise<void>;
}

export const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  open,
  onClose,
  githubRepo,
  onSaveGithubRepo,
  updateResult,
  isChecking,
  onCheckUpdate,
}) => {
  const [repoInput, setRepoInput] = useState(githubRepo);
  const [repoError, setRepoError] = useState('');
  const [confirmInstallStep, setConfirmInstallStep] = useState(false);

  const handleSaveRepoAndCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setRepoError('');
    const trimmed = repoInput.trim();
    if (!trimmed) {
      setConfiguredGithubRepo('');
      onSaveGithubRepo('');
      return;
    }
    const clean = sanitizeGithubRepo(trimmed);
    if (!clean) {
      setRepoError('সঠিক ফরম্যাট লিখুন: যেমন owner/repository বা পূর্ণ GitHub URL');
      return;
    }
    setConfiguredGithubRepo(clean);
    onSaveGithubRepo(clean);
    setRepoInput(clean);
    await onCheckUpdate(clean);
  };

  const handleConfirmedApkDownload = () => {
    const url = updateResult?.release?.apkAsset?.downloadUrl || updateResult?.release?.htmlUrl;
    if (!url) return;
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.download = updateResult?.release?.apkAsset?.name || 'milk-business-hisab.apk';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setConfirmInstallStep(false);
  };

  const release = updateResult?.release;
  const hasUpdate = Boolean(updateResult?.hasUpdate && release);

  return (
    <ModalSheet
      open={open}
      onClose={() => {
        setConfirmInstallStep(false);
        onClose();
      }}
      title="অ্যাপ আপডেট (GitHub Releases)"
    >
      <div className="space-y-4">
        {/* Current Installed Version Card */}
        <div className="rounded-2xl bg-[#EEF5FE] dark:bg-[#152840] border border-[#D4E4F7] dark:border-[#243E5E] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#4C6888] dark:text-[#98B4D4]">বর্তমান ইনস্টলকৃত ভার্সন</p>
            <p className="text-lg font-bold font-num text-[#0F2540] dark:text-white mt-0.5">
              v{APP_INFO.version} <span className="text-xs font-medium text-[#4C6888] dark:text-[#98B4D4]">(Build {APP_INFO.buildNumber})</span>
            </p>
          </div>
          <button
            type="button"
            disabled={isChecking}
            onClick={() => void onCheckUpdate()}
            className="min-h-[44px] px-4 rounded-xl bg-[#0A5EC7] hover:bg-[#084EA8] text-white text-xs font-semibold flex items-center gap-2 shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />
            {isChecking ? 'যাচাই হচ্ছে...' : 'আপডেট খুঁজুন'}
          </button>
        </div>

        {/* Status Result Display */}
        {updateResult && updateResult.status === 'update-available' && release && !confirmInstallStep && (
          <div className="rounded-2xl bg-[#E9F7EF] dark:bg-[#112B20] border border-[#B2E1C4] dark:border-[#1E523A] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-[#0F6E37] dark:text-[#6EE7A0]">
                  নতুন আপডেট পাওয়া গেছে: {release.tagName}
                </p>
                <p className="text-xs text-[#2D6644] dark:text-[#A3E5BE] mt-0.5">
                  {release.name}
                  {release.apkAsset ? ` · APK সাইজ: ${formatFileSize(release.apkAsset.sizeBytes)}` : ''}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[#138A47] text-white text-[11px] font-bold">
                নতুন
              </span>
            </div>

            {release.body && (
              <div className="rounded-xl bg-white/80 dark:bg-[#0B1E16] p-3 text-xs text-[#223F2E] dark:text-[#C5E8D3] whitespace-pre-line max-h-40 overflow-y-auto">
                {release.body}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setConfirmInstallStep(true)}
                className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#138A47] hover:bg-[#0F723B] text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                {release.apkAsset ? 'APK ডাউনলোড ও ইনস্টল করুন' : 'রিলিজ পেজ খুলুন'}
              </button>
              <a
                href={release.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] px-3 rounded-xl border border-[#8FD0AB] dark:border-[#2E6E4E] text-[#0F6E37] dark:text-[#6EE7A0] text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                বিস্তারিত
              </a>
            </div>
          </div>
        )}

        {/* Safe Android Install Confirmation Step */}
        {hasUpdate && release && confirmInstallStep && (
          <div className="rounded-2xl bg-[#FFF6E5] dark:bg-[#2E220D] border border-[#F0CA7A] dark:border-[#5E4518] p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-[#B45309] dark:text-[#FBBF24] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#7C3A05] dark:text-[#FCD34D]">
                  নিরাপদ Android ইনস্টল নিশ্চিতকরণ
                </p>
                <p className="text-xs text-[#6B400B] dark:text-[#FDE68A] leading-relaxed">
                  আপনি <strong>{release.tagName}</strong> ভার্সনের APK ডাউনলোড করতে যাচ্ছেন
                  {release.apkAsset ? ` (${formatFileSize(release.apkAsset.sizeBytes)})` : ''}।
                  ডাউনলোডের পর ফাইলটিতে ট্যাপ করলে Android আপনাকে ইনস্টল করার অনুমতি (Install unknown apps) জিজ্ঞাসা করবে। অনুগ্রহ করে কেবল আপনার বিশ্বস্ত <strong>{updateResult.repo}</strong> রিপোজিটরি থেকেই আপডেট ইনস্টল করুন।
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmInstallStep(false)}
                className="flex-1 min-h-[44px] rounded-xl border border-[#D8B46D] dark:border-[#6B501D] text-[#6B400B] dark:text-[#FDE68A] text-sm font-medium"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={handleConfirmedApkDownload}
                className="flex-1 min-h-[44px] rounded-xl bg-[#0A5EC7] hover:bg-[#084EA8] text-white text-sm font-semibold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                নিশ্চিত ও ডাউনলোড
              </button>
            </div>
          </div>
        )}

        {updateResult && updateResult.status === 'up-to-date' && (
          <div className="rounded-xl bg-[#E9F7EF] dark:bg-[#112B20] border border-[#BDE5CC] dark:border-[#1E523A] p-3.5 flex items-center gap-2.5 text-xs text-[#0F6E37] dark:text-[#6EE7A0]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>আপনি সর্বশেষ ভার্সন (v{APP_INFO.version}) ব্যবহার করছেন। নতুন কোনো আপডেট নেই।</span>
          </div>
        )}

        {updateResult &&
          (updateResult.status === 'error' ||
            updateResult.status === 'offline' ||
            updateResult.status === 'no-release') && (
            <div className="rounded-xl bg-[#FEF3F2] dark:bg-[#321818] border border-[#FECDCA] dark:border-[#5D2929] p-3.5 flex items-start gap-2.5 text-xs text-[#B42318] dark:text-[#FCA5A5]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{updateResult.errorMessage || 'নতুন কোনো Release পাওয়া যায়নি।'}</span>
            </div>
          )}

        {/* GitHub Repository Configuration */}
        <form onSubmit={(e) => void handleSaveRepoAndCheck(e)} className="pt-3 border-t border-[#E6EEF8] dark:border-[#1E334D] space-y-2.5">
          <label
            htmlFor="github-repo-input"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#1D3552] dark:text-[#C5D8EC]"
          >
            <GitBranch className="w-3.5 h-3.5 text-[#0A5EC7] dark:text-[#66AEFF]" />
            GitHub Releases রিপোজিটরি (owner/repo)
          </label>
          <p className="text-[11px] text-[#55708F] dark:text-[#91ADC9]">
            GitHub Actions দিয়ে তৈরি APK Release স্বয়ংক্রিয়ভাবে যাচাই করতে রিপোজিটরির নাম সেট করুন। নতুন রিলিজ পাওয়া গেলেই কেবল লাল আপডেট ব্যাজ দেখাবে।
          </p>
          <div className="flex gap-2">
            <input
              id="github-repo-input"
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="যেমন: poranstudio/milk-business-hisab"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F4F8FD] dark:bg-[#0C1929] border border-[#CBD9EC] dark:border-[#243E5E] text-sm text-[#10253F] dark:text-[#EAF2FC]"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-[#0B2C5D] hover:bg-[#0D3878] text-white text-xs font-semibold whitespace-nowrap"
            >
              সংরক্ষণ
            </button>
          </div>
          {repoError && <p className="text-xs text-[#D92D20] dark:text-[#FF7B72]">{repoError}</p>}
        </form>
      </div>
    </ModalSheet>
  );
};
