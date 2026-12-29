import React from 'react';
import { ShieldCheck, Lock, Database, HardDriveDownload, Smartphone } from 'lucide-react';
import { ModalSheet } from './ModalSheet';
import { firebaseConfig } from '../services/firebase';

interface SecurityPrivacyModalProps {
  open: boolean;
  onClose: () => void;
}

export const SecurityPrivacyModal: React.FC<SecurityPrivacyModalProps> = ({ open, onClose }) => (
  <ModalSheet open={open} onClose={onClose} title="নিরাপত্তা ও গোপনীয়তা">
    <div className="space-y-4 text-sm text-[#2A425E] dark:text-[#C5D8EC]">
      <div className="p-4 rounded-2xl bg-[#E9F7EF] dark:bg-[#112B20] border border-[#BDE5CC] dark:border-[#1E523A] flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#138A47] dark:text-[#5BE093] shrink-0 mt-0.5" />
        <p className="text-xs leading-relaxed">
          আপনার ব্যবসার সব হিসাব সম্পূর্ণ ব্যক্তিগত। প্রতিটি ব্যবহারকারীর ডেটা আলাদা Firebase User ID দিয়ে সুরক্ষিত এবং Firestore Security Rules দ্বারা যাচাইকৃত।
        </p>
      </div>

      <ul className="space-y-3">
        <li className="flex items-start gap-3">
          <Lock className="w-4 h-4 text-[#0A5EC7] dark:text-[#66AEFF] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#10253F] dark:text-white">Google Sign-In নিরাপত্তা</p>
            <p className="text-xs text-[#516B88] dark:text-[#96B2D0]">
              কোনো পাসওয়ার্ড সংরক্ষণ করা হয় না; কেবল নিরাপদ Google OAuth সেশনের মাধ্যমে প্রবেশ করা হয়।
            </p>
          </div>
        </li>
        <li className="flex items-start gap-3">
          <Database className="w-4 h-4 text-[#0A5EC7] dark:text-[#66AEFF] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#10253F] dark:text-white">অফলাইন-ফার্স্ট সংরক্ষণ</p>
            <p className="text-xs text-[#516B88] dark:text-[#96B2D0]">
              ইন্টারনেট না থাকলেও হিসাব ডিভাইসে নিরাপদ থাকে এবং অনলাইনে এলেই ক্লাউড প্রজেক্ট{' '}
              <span className="font-mono-num">{firebaseConfig.projectId}</span>-এ স্বয়ংক্রিয়ভাবে সিঙ্ক হয়।
            </p>
          </div>
        </li>
        <li className="flex items-start gap-3">
          <HardDriveDownload className="w-4 h-4 text-[#0A5EC7] dark:text-[#66AEFF] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#10253F] dark:text-white">নিজস্ব JSON ব্যাকআপ</p>
            <p className="text-xs text-[#516B88] dark:text-[#96B2D0]">
              সেটিংস থেকে যেকোনো সময় আপনার সম্পূর্ণ ডেটার JSON ব্যাকআপ ডাউনলোড ও রিস্টোর করতে পারবেন।
            </p>
          </div>
        </li>
        <li className="flex items-start gap-3">
          <Smartphone className="w-4 h-4 text-[#0A5EC7] dark:text-[#66AEFF] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#10253F] dark:text-white">নিরাপদ APK আপডেট</p>
            <p className="text-xs text-[#516B88] dark:text-[#96B2D0]">
              নতুন APK কেবল আপনার অনুমোদিত GitHub Releases লিংক থেকে ডাউনলোড হয় এবং ইনস্টল করার আগে Android-এর নিজস্ব নিশ্চিতকরণ ধাপ দেখানো হয়।
            </p>
          </div>
        </li>
      </ul>

      <button
        type="button"
        onClick={onClose}
        className="w-full min-h-[44px] rounded-xl bg-[#0A5EC7] hover:bg-[#084EA8] text-white text-sm font-semibold"
      >
        বুঝেছি
      </button>
    </div>
  </ModalSheet>
);
