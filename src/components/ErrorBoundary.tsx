import React from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'অপ্রত্যাশিত ত্রুটি ঘটেছে।' };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F6F8F7] dark:bg-[#0B1210] p-6">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-6 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-[#111A16] dark:text-[#ECF3F0]">
              একটি সমস্যা হয়েছে
            </h1>
            <p className="text-sm text-[#4F6158] dark:text-[#9BB0A5] break-words">
              আপনার লোকাল ডেটা নিরাপদ আছে। পুনরায় চেষ্টা করুন।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0D6B4E] hover:bg-[#0A573F] text-white font-semibold text-sm transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              অ্যাপ রিলোড করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
