import React, { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronRight,
  ArrowRight,
  Clock,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Droplets,
  Wallet,
  ShoppingCart,
  AlertTriangle,
  Settings,
  Milk,
  Coins,
  Plus,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  CartesianGrid,
} from 'recharts';
import { useBusiness } from '../context/BusinessContext';
import type { AppTab, SummaryPeriod } from '../types/models';
import {
  buildBusinessSummaryData,
  buildUnifiedActivityList,
  calculatePeriodSummary,
  calculateTargetProgress,
  formatActivityTimestamp,
  formatCurrency,
  formatLiters,
  getBengaliFullDate,
  getLocalDateString,
} from '../utils/accounting';

interface DashboardViewProps {
  onNavigate: (tab: AppTab) => void;
  onQuickAddSale: () => void;
  onQuickAddPayment: () => void;
  onQuickAddExpense: () => void;
  onQuickAddCustomer: () => void;
}

const PERIOD_LABELS: Record<SummaryPeriod, string> = {
  today: 'আজ',
  week: 'এই সপ্তাহ',
  month: 'এই মাস',
  year: 'এই বছর',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onQuickAddSale,
  onQuickAddPayment,
  onQuickAddExpense,
}) => {
  const { milkSales, customerPayments, expenses, dailyTargets, settings } = useBusiness();
  const [summaryPeriod, setSummaryPeriod] = useState<SummaryPeriod>('month');

  const todayStr = getLocalDateString();
  const sym = settings.currencySymbol || '৳';

  const todaySummary = useMemo(
    () => calculatePeriodSummary(milkSales, customerPayments, expenses, todayStr, todayStr),
    [milkSales, customerPayments, expenses, todayStr],
  );

  const targetProgress = useMemo(
    () =>
      calculateTargetProgress(
        todayStr,
        milkSales,
        settings.dailyRevenueTarget,
        settings.dailyLitersTarget,
        dailyTargets,
      ),
    [todayStr, milkSales, settings.dailyRevenueTarget, settings.dailyLitersTarget, dailyTargets],
  );

  const businessSummary = useMemo(
    () => buildBusinessSummaryData(summaryPeriod, milkSales, customerPayments, expenses, todayStr),
    [summaryPeriod, milkSales, customerPayments, expenses, todayStr],
  );

  const recentActivities = useMemo(
    () => buildUnifiedActivityList(milkSales, customerPayments, expenses).slice(0, 5),
    [milkSales, customerPayments, expenses],
  );

  const pctRaw = targetProgress.revenueTarget > 0 ? targetProgress.revenuePercent : 0;
  const pctDisplay = Math.round(pctRaw);
  const pctClamped = Math.max(0, Math.min(100, pctRaw));

  // Circular ring math
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pctClamped / 100) * circumference;

  const hasChartActivity = businessSummary.chartPoints.some(
    (p) => p.sales > 0 || p.expenses > 0 || p.collected > 0,
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Daily Target Card (overlapping softly below blue cow header on mobile) */}
      <section
        aria-label="আজকের টার্গেট"
        className="-mt-6 md:mt-0 relative z-10 rounded-2xl bg-white dark:bg-[#101F32] border border-[#DCE8F8] dark:border-[#1E3552] shadow-[0_4px_18px_rgba(11,64,132,0.08)] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] dark:bg-[#133824] text-[#116434] dark:text-[#6EE7A0] text-xs font-semibold">
            <Calendar className="w-3.5 h-3.5" />
            <span>আজ, {getBengaliFullDate(todayStr)}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-xs font-semibold text-[#0A5EC7] dark:text-[#66AEFF] hover:underline"
          >
            টার্গেট পরিবর্তন
          </button>
        </div>

        <div className="grid grid-cols-[1fr_auto] items-center gap-4">
          {/* Left: Target Dart + Amount */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <TargetDartIcon className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-[#163456] dark:text-[#B8CDE4]">
                আজকের টার্গেট
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold font-num text-[#0E6A2E] dark:text-[#5BE093] leading-tight truncate">
                {formatCurrency(targetProgress.revenueTarget, sym)}
              </p>
              <p className="text-xs sm:text-sm font-semibold text-[#1E3F66] dark:text-[#A9C4E2] flex items-center gap-1 mt-0.5">
                <Droplets className="w-3.5 h-3.5 text-[#0A6ED1] dark:text-[#60A5FA]" />
                <span className="font-num">{formatLiters(targetProgress.litersTarget)}</span>
                {targetProgress.remainingRevenue > 0 && (
                  <span className="hidden sm:inline text-xs font-normal text-[#54708F] dark:text-[#89A5C4] ml-2">
                    (বাকি {formatCurrency(targetProgress.remainingRevenue, sym)})
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Right: Circular Progress Ring */}
          <div className="flex items-center gap-3 sm:gap-5 border-l border-[#E2ECF7] dark:border-[#1E3552] pl-4 sm:pl-6 shrink-0">
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="9"
                  className="text-[#DDE7F2] dark:text-[#203754]"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke="#12A146"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-tight">
                <span className="text-lg sm:text-xl font-extrabold font-num text-[#0F2540] dark:text-white">
                  {pctDisplay}%
                </span>
                <span className="text-[10px] sm:text-[11px] font-semibold text-[#3C5673] dark:text-[#A4BED9]">
                  পূর্ণ হয়েছে
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Horizontal Progress Bar */}
        <div className="w-full h-2.5 rounded-full bg-[#DCE6F2] dark:bg-[#1E3450] overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#0F963D] to-[#22C55E] transition-all duration-500"
            style={{ width: `${pctClamped}%` }}
          />
        </div>
      </section>

      {/* 2. 4 Tinted KPI Metric Cards (2x2 mobile, 4-col desktop) */}
      <section aria-label="আজকের সারসংক্ষেপ কার্ড" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Milk Sold */}
        <button
          type="button"
          onClick={() => onNavigate('customers')}
          className="text-left rounded-2xl bg-gradient-to-br from-[#EAF4FF] to-[#D7ECFF] dark:from-[#10263F] dark:to-[#0C1E33] border border-[#BBD9FB] dark:border-[#1E446E] p-3.5 sm:p-4 shadow-xs hover:shadow-md transition-shadow flex items-center justify-between gap-2 min-h-[104px]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="hidden sm:flex w-11 h-11 rounded-xl bg-white/75 dark:bg-[#173556] items-center justify-center shrink-0">
              <Milk className="w-6 h-6 text-[#0A6ED1] dark:text-[#60A5FA]" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold text-[#184473] dark:text-[#9AC6F7] leading-snug">
                আজকের দুধ বিক্রি
              </p>
              <p className="text-lg sm:text-xl font-extrabold font-num text-[#094C9E] dark:text-[#7CC0FF] leading-tight mt-0.5 truncate">
                {formatLiters(todaySummary.totalLiters)}
              </p>
              <p className="text-[11px] font-medium text-[#2A537E] dark:text-[#A5C6EA] mt-0.5 truncate font-num">
                মোট আয়: {formatCurrency(todaySummary.totalSalesRevenue, sym)}
              </p>
            </div>
          </div>
          <span className="w-7 h-7 rounded-full bg-[#0A6ED1] text-white flex items-center justify-center shrink-0">
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>

        {/* Collected Cash */}
        <button
          type="button"
          onClick={onQuickAddPayment}
          className="text-left rounded-2xl bg-gradient-to-br from-[#EAFAF0] to-[#D4F5E2] dark:from-[#0F2A1D] dark:to-[#0C2117] border border-[#B2E6C8] dark:border-[#1E5238] p-3.5 sm:p-4 shadow-xs hover:shadow-md transition-shadow flex items-center justify-between gap-2 min-h-[104px]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="hidden sm:flex w-11 h-11 rounded-xl bg-white/75 dark:bg-[#163D2B] items-center justify-center shrink-0">
              <Wallet className="w-6 h-6 text-[#139445] dark:text-[#4ADE80]" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold text-[#155C32] dark:text-[#86EFAC] leading-snug">
                জমা টাকা
              </p>
              <p className="text-lg sm:text-xl font-extrabold font-num text-[#0D6E33] dark:text-[#5BE093] leading-tight mt-0.5 truncate">
                {formatCurrency(todaySummary.totalCashCollected, sym)}
              </p>
              <p className="text-[11px] font-medium text-[#2A6E45] dark:text-[#9BE8BA] mt-0.5 truncate">
                আজকের আদায়
              </p>
            </div>
          </div>
          <span className="w-7 h-7 rounded-full bg-[#139445] text-white flex items-center justify-center shrink-0">
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>

        {/* Daily Expense */}
        <button
          type="button"
          onClick={() => onNavigate('expenses')}
          className="text-left rounded-2xl bg-gradient-to-br from-[#FFF0F2] to-[#FDE0E5] dark:from-[#30151C] dark:to-[#241016] border border-[#F8C2CC] dark:border-[#5D2634] p-3.5 sm:p-4 shadow-xs hover:shadow-md transition-shadow flex items-center justify-between gap-2 min-h-[104px]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="hidden sm:flex w-11 h-11 rounded-xl bg-white/75 dark:bg-[#441E28] items-center justify-center shrink-0">
              <ShoppingCart className="w-6 h-6 text-[#D91E36] dark:text-[#FB7185]" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold text-[#8A1828] dark:text-[#FDA4AF] leading-snug">
                আজকের খরচ
              </p>
              <p className="text-lg sm:text-xl font-extrabold font-num text-[#B8142B] dark:text-[#FF7A8F] leading-tight mt-0.5 truncate">
                {formatCurrency(todaySummary.totalExpenses, sym)}
              </p>
              <p className="text-[11px] font-medium text-[#91303E] dark:text-[#FBB6C1] mt-0.5 truncate">
                বাজার ও খাদ্য
              </p>
            </div>
          </div>
          <span className="w-7 h-7 rounded-full bg-[#D91E36] text-white flex items-center justify-center shrink-0">
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>

        {/* Customer Due */}
        <button
          type="button"
          onClick={() => onNavigate('customers')}
          className="text-left rounded-2xl bg-gradient-to-br from-[#FFF6E8] to-[#FFE9C7] dark:from-[#30220F] dark:to-[#241A0B] border border-[#F9D092] dark:border-[#5F4217] p-3.5 sm:p-4 shadow-xs hover:shadow-md transition-shadow flex items-center justify-between gap-2 min-h-[104px]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="hidden sm:flex w-11 h-11 rounded-xl bg-white/75 dark:bg-[#443114] items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6 text-[#D96B00] dark:text-[#FBBF24]" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold text-[#7E4200] dark:text-[#FCD34D] leading-snug">
                ক্রেতার কাছে বাকি
              </p>
              <p className="text-lg sm:text-xl font-extrabold font-num text-[#C05600] dark:text-[#FBBF24] leading-tight mt-0.5 truncate">
                {formatCurrency(todaySummary.allTimeOutstandingDue, sym)}
              </p>
              <p className="text-[11px] font-medium text-[#8B4F10] dark:text-[#FDE68A] mt-0.5 truncate">
                সর্বমোট বকেয়া
              </p>
            </div>
          </div>
          <span className="w-7 h-7 rounded-full bg-[#EA7A00] text-white flex items-center justify-center shrink-0">
            <ChevronRight className="w-4 h-4" />
          </span>
        </button>
      </section>

      {/* 3. 4 Colorful Quick Action Buttons */}
      <section aria-label="দ্রুত কাজ" className="grid grid-cols-4 gap-2.5 sm:gap-4">
        <QuickActionTile
          label="দুধ বিক্রি"
          gradient="from-[#0A84FF] to-[#0052CC]"
          onClick={onQuickAddSale}
          icon={<Milk className="w-7 h-7 sm:w-8 sm:h-8 text-white" />}
        />
        <QuickActionTile
          label="বাজার খরচ"
          gradient="from-[#28C745] to-[#0E8A2A]"
          onClick={onQuickAddExpense}
          icon={<ShoppingCart className="w-7 h-7 sm:w-8 sm:h-8 text-white" />}
        />
        <QuickActionTile
          label="রিপোর্ট"
          gradient="from-[#A855F7] to-[#6B21A8]"
          onClick={() => onNavigate('reports')}
          icon={<BarChart3 className="w-7 h-7 sm:w-8 sm:h-8 text-white" />}
        />
        <QuickActionTile
          label="সেটিংস"
          gradient="from-[#06B6B0] to-[#0D757E]"
          onClick={() => onNavigate('settings')}
          icon={<Settings className="w-7 h-7 sm:w-8 sm:h-8 text-white" />}
        />
      </section>

      {/* Desktop 2-Col / Mobile Stack for Business Summary & Recent Activity */}
      <div className="grid lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* 4. Business Summary Card with Real Recharts AreaChart */}
        <section
          aria-label="ব্যবসার সারসংক্ষেপ"
          className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#101F32] border border-[#DCE8F8] dark:border-[#1E3552] shadow-[0_4px_16px_rgba(11,64,132,0.06)] p-4 sm:p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <BarChart3 className="w-5 h-5 text-[#6D28D9] dark:text-[#A78BFA] shrink-0" />
              <h2 className="text-base sm:text-lg font-bold text-[#0F2540] dark:text-white truncate">
                ব্যবসার সারসংক্ষেপ
              </h2>
            </div>

            <select
              aria-label="সময়কাল নির্বাচন করুন"
              value={summaryPeriod}
              onChange={(e) => setSummaryPeriod(e.target.value as SummaryPeriod)}
              className="min-h-[38px] px-3 rounded-xl bg-[#EBF3FD] dark:bg-[#182E49] border border-[#C9DCF5] dark:border-[#26466B] text-xs sm:text-sm font-semibold text-[#113A6D] dark:text-[#A8CEFF] focus:outline-none focus:ring-2 focus:ring-[#0A6ED1]"
            >
              {(Object.keys(PERIOD_LABELS) as SummaryPeriod[]).map((key) => (
                <option key={key} value={key}>
                  {PERIOD_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#E3ECF7] dark:divide-[#1E3552]">
            <SummaryStat
              label="মোট বিক্রি"
              value={formatCurrency(businessSummary.totalSales, sym)}
              tone="green"
              delta={businessSummary.salesDeltaPercent}
            />
            <SummaryStat
              label="মোট খরচ"
              value={formatCurrency(businessSummary.totalExpenses, sym)}
              tone="red"
              delta={businessSummary.expensesDeltaPercent}
              invertGood
            />
            <SummaryStat
              label="সম্ভাব্য লাভ"
              value={formatCurrency(businessSummary.estimatedProfit, sym)}
              tone={businessSummary.estimatedProfit >= 0 ? 'green' : 'red'}
              delta={businessSummary.profitDeltaPercent}
            />
          </div>

          {/* Real Recharts Smooth Area Chart */}
          <div className="h-44 sm:h-48 w-full pt-1">
            {hasChartActivity ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={businessSummary.chartPoints}
                  margin={{ top: 8, right: 8, left: 4, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="dashSalesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16A34A" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#16A34A" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.22)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      border: '1px solid #DCE8F8',
                      fontSize: 12,
                      backgroundColor: '#ffffff',
                      color: '#0F2540',
                    }}
                    formatter={(value: unknown, name: unknown) => {
                      const labelMap: Record<string, string> = {
                        sales: 'বিক্রি',
                        expenses: 'খরচ',
                        profit: 'লাভ',
                      };
                      const num = typeof value === 'number' ? value : Number(value) || 0;
                      const key = String(name ?? '');
                      return [formatCurrency(num, sym), labelMap[key] || key];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    name="sales"
                    stroke="#129944"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#dashSalesGrad)"
                    dot={{ r: 3, fill: '#129944', strokeWidth: 1.5, stroke: '#fff' }}
                    activeDot={{ r: 5 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full rounded-xl bg-[#F4F8FD] dark:bg-[#0B192B] border border-dashed border-[#CBDCF0] dark:border-[#1E3552] flex flex-col items-center justify-center text-center px-4">
                <p className="text-xs sm:text-sm font-medium text-[#4D6988] dark:text-[#91ADC9]">
                  {PERIOD_LABELS[summaryPeriod]}-এ এখনো কোনো বিক্রি বা খরচের তথ্য নেই।
                </p>
                <p className="text-[11px] text-[#6B85A1] dark:text-[#7593B3] mt-1">
                  প্রথম হিসাব যোগ করলেই গ্রাফ স্বয়ংক্রিয়ভাবে তৈরি হবে।
                </p>
              </div>
            )}
          </div>
        </section>

        {/* 5. Recent Activity Card */}
        <section
          aria-label="সাম্প্রতিক কার্যক্রম"
          className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#101F32] border border-[#DCE8F8] dark:border-[#1E3552] shadow-[0_4px_16px_rgba(11,64,132,0.06)] p-4 sm:p-5 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-full bg-[#DCFCE7] dark:bg-[#133824] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-[#129944] dark:text-[#5BE093]" />
              </span>
              <h2 className="text-base sm:text-lg font-bold text-[#0F2540] dark:text-white truncate">
                সাম্প্রতিক কার্যক্রম
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-full bg-[#E8F1FE] dark:bg-[#193352] hover:bg-[#D6E7FC] dark:hover:bg-[#21426A] text-xs font-semibold text-[#0A5EC7] dark:text-[#7FB8FF] whitespace-nowrap shrink-0"
            >
              আরও দেখুন
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentActivities.length === 0 ? (
            <div className="flex-1 min-h-[160px] flex flex-col items-center justify-center text-center py-6 px-3 gap-3">
              <p className="text-sm text-[#4D6988] dark:text-[#91ADC9]">
                এখনো কোনো লেনদেন যুক্ত করা হয়নি।
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={onQuickAddSale}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[#0A6ED1] hover:bg-[#0858A8] text-white text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                  দুধ বিক্রি যোগ
                </button>
                <button
                  type="button"
                  onClick={onQuickAddExpense}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl border border-[#CBD9EC] dark:border-[#243E5E] text-[#14304F] dark:text-[#DCE8F6] text-xs font-semibold"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  বাজার খরচ
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#EAF1FA] dark:divide-[#1D324D]">
              {recentActivities.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate('transactions')}
                  className="w-full py-3 flex items-center justify-between gap-2.5 text-left hover:bg-[#F5F9FE] dark:hover:bg-[#152840] rounded-xl px-1.5 -mx-1.5 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        item.kind === 'sale'
                          ? 'bg-[#E6F2FF] dark:bg-[#142D4A] text-[#0A6ED1] dark:text-[#60A5FA]'
                          : item.kind === 'expense'
                          ? 'bg-[#FDECEF] dark:bg-[#3A1922] text-[#D91E36] dark:text-[#FB7185]'
                          : 'bg-[#FFF5D6] dark:bg-[#3A2D10] text-[#C98A00] dark:text-[#FCD34D]'
                      }`}
                    >
                      {item.kind === 'sale' && <Milk className="w-4 h-4" />}
                      {item.kind === 'expense' && <ShoppingCart className="w-4 h-4" />}
                      {item.kind === 'payment' && <Coins className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#10253F] dark:text-[#EAF2FC] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#5C7591] dark:text-[#8DA8C6] truncate">
                        {formatActivityTimestamp(item.date, item.recordedAt, todayStr, settings.dateFormat)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold font-num whitespace-nowrap shrink-0 ${
                      item.isIncome
                        ? 'text-[#0E8A38] dark:text-[#5BE093]'
                        : 'text-[#D91E36] dark:text-[#FF7A8F]'
                    }`}
                  >
                    {formatCurrency(item.amount, sym)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

const QuickActionTile: React.FC<{
  label: string;
  gradient: string;
  icon: React.ReactNode;
  onClick: () => void;
}> = ({ label, gradient, icon, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`rounded-2xl bg-gradient-to-b ${gradient} text-white p-3 sm:p-4 min-h-[82px] sm:min-h-[92px] shadow-md hover:brightness-105 active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-1.5`}
  >
    {icon}
    <span className="text-[11px] sm:text-sm font-bold leading-tight text-center whitespace-nowrap">
      {label}
    </span>
  </button>
);

const SummaryStat: React.FC<{
  label: string;
  value: string;
  tone: 'green' | 'red';
  delta: number | null;
  invertGood?: boolean;
}> = ({ label, value, tone, delta, invertGood = false }) => {
  const isPositiveDelta = delta !== null && delta >= 0;
  const deltaGood = invertGood ? !isPositiveDelta : isPositiveDelta;
  return (
    <div className="px-2 sm:px-3 first:pl-0 last:pr-0 min-w-0">
      <p className="text-[11px] sm:text-xs font-medium text-[#4D6785] dark:text-[#96B1CF] truncate">
        {label}
      </p>
      <p
        className={`text-sm sm:text-lg font-extrabold font-num leading-tight mt-0.5 truncate ${
          tone === 'green'
            ? 'text-[#0D7E36] dark:text-[#5BE093]'
            : 'text-[#C91D2A] dark:text-[#FF7A8F]'
        }`}
      >
        {value}
      </p>
      {delta !== null ? (
        <p
          className={`inline-flex items-center gap-0.5 text-[11px] font-bold font-num mt-0.5 ${
            deltaGood
              ? 'text-[#139445] dark:text-[#5BE093]'
              : 'text-[#D91E36] dark:text-[#FF7A8F]'
          }`}
        >
          {isPositiveDelta ? (
            <TrendingUp className="w-3 h-3" />
          ) : (
            <TrendingDown className="w-3 h-3" />
          )}
          {Math.abs(delta)}%
        </p>
      ) : (
        <p className="text-[10px] text-[#7D96B2] dark:text-[#6E89A8] mt-0.5">—</p>
      )}
    </div>
  );
};

const TargetDartIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
    <circle cx="30" cy="34" r="26" fill="none" stroke="#129944" strokeWidth="4.5" />
    <circle cx="30" cy="34" r="18" fill="none" stroke="#129944" strokeWidth="4" />
    <circle cx="30" cy="34" r="10" fill="none" stroke="#129944" strokeWidth="4" />
    <circle cx="30" cy="34" r="4" fill="#129944" />
    <line x1="30" y1="34" x2="52" y2="12" stroke="#0F6E33" strokeWidth="4" strokeLinecap="round" />
    <polygon points="54,10 47,11 53,17" fill="#129944" />
    <polygon points="56,14 59,6 51,9" fill="#22C55E" />
  </svg>
);
