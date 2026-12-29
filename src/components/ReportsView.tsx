import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Target } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { useBusiness } from '../context/BusinessContext';
import type { ReportPeriod } from '../types/models';
import {
  buildDailyChartData,
  buildMonthlyChartData,
  buildWeeklyChartData,
  buildYearlyChartData,
  calculatePeriodSummary,
  calculateTargetProgress,
  formatCurrency,
  formatDisplayDate,
  formatLiters,
  getLocalDateString,
  getMonthNameBengali,
  getWeekBounds,
  shiftLocalDate,
} from '../utils/accounting';

const PERIOD_TABS: Array<{ id: ReportPeriod; label: string }> = [
  { id: 'daily', label: 'দৈনিক' },
  { id: 'weekly', label: 'সাপ্তাহিক' },
  { id: 'monthly', label: 'মাসিক' },
  { id: 'yearly', label: 'বার্ষিক' },
];

export const ReportsView: React.FC = () => {
  const { milkSales, customerPayments, expenses, dailyTargets, settings } = useBusiness();
  const sym = settings.currencySymbol || '৳';
  const todayStr = getLocalDateString();
  const now = new Date();

  const [period, setPeriod] = useState<ReportPeriod>('daily');
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1); // 1..12

  const { startDate, endDate, periodTitle } = useMemo(() => {
    if (period === 'daily') {
      return {
        startDate: selectedDate,
        endDate: selectedDate,
        periodTitle: formatDisplayDate(selectedDate, settings.dateFormat),
      };
    }
    if (period === 'weekly') {
      const bounds = getWeekBounds(selectedDate);
      return {
        startDate: bounds.start,
        endDate: bounds.end,
        periodTitle: `${formatDisplayDate(bounds.start, settings.dateFormat)} – ${formatDisplayDate(bounds.end, settings.dateFormat)}`,
      };
    }
    if (period === 'monthly') {
      const mPad = String(selectedMonth).padStart(2, '0');
      const lastDay = new Date(selectedYear, selectedMonth, 0).getDate();
      return {
        startDate: `${selectedYear}-${mPad}-01`,
        endDate: `${selectedYear}-${mPad}-${String(lastDay).padStart(2, '0')}`,
        periodTitle: `${getMonthNameBengali(selectedMonth)} ${selectedYear}`,
      };
    }
    return {
      startDate: `${selectedYear}-01-01`,
      endDate: `${selectedYear}-12-31`,
      periodTitle: `সাল ${selectedYear}`,
    };
  }, [period, selectedDate, selectedMonth, selectedYear, settings.dateFormat]);

  const summary = useMemo(
    () => calculatePeriodSummary(milkSales, customerPayments, expenses, startDate, endDate),
    [milkSales, customerPayments, expenses, startDate, endDate],
  );

  const dailyTarget = useMemo(
    () =>
      calculateTargetProgress(
        selectedDate,
        milkSales,
        settings.dailyRevenueTarget,
        settings.dailyLitersTarget,
        dailyTargets,
      ),
    [selectedDate, milkSales, settings.dailyRevenueTarget, settings.dailyLitersTarget, dailyTargets],
  );

  const chartData = useMemo(() => {
    if (period === 'daily') {
      return buildDailyChartData(selectedDate, milkSales, customerPayments, expenses, 7);
    }
    if (period === 'weekly') {
      return buildWeeklyChartData(selectedDate, milkSales, customerPayments, expenses);
    }
    if (period === 'monthly') {
      return buildMonthlyChartData(
        selectedYear,
        selectedMonth,
        milkSales,
        customerPayments,
        expenses,
      );
    }
    return buildYearlyChartData(selectedYear, milkSales, customerPayments, expenses);
  }, [period, selectedDate, selectedYear, selectedMonth, milkSales, customerPayments, expenses]);

  const hasChartData = chartData.some((d) => d.sales > 0 || d.expenses > 0 || d.collected > 0);

  const handleStep = (direction: -1 | 1) => {
    if (period === 'daily') {
      setSelectedDate((d) => shiftLocalDate(d, direction));
    } else if (period === 'weekly') {
      setSelectedDate((d) => shiftLocalDate(d, direction * 7));
    } else if (period === 'monthly') {
      let nextM = selectedMonth + direction;
      let nextY = selectedYear;
      if (nextM < 1) {
        nextM = 12;
        nextY -= 1;
      } else if (nextM > 12) {
        nextM = 1;
        nextY += 1;
      }
      setSelectedMonth(nextM);
      setSelectedYear(nextY);
    } else {
      setSelectedYear((y) => y + direction);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111A16] dark:text-[#ECF3F0]">
            ব্যবসার রিপোর্ট
          </h1>
          <p className="text-xs sm:text-sm text-[#5A6D63] dark:text-[#8CA397] mt-0.5">
            বাস্তব লেনদেনের ভিত্তিতে স্বয়ংক্রিয় লাভ-ক্ষতি ও নগদ প্রবাহ হিসাব
          </p>
        </div>

        {/* Period Tabs */}
        <div
          role="tablist"
          aria-label="রিপোর্ট সময়সীমা"
          className="grid grid-cols-4 w-full sm:w-auto sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#EAEFED] dark:bg-[#0E1714]"
        >
          {PERIOD_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={period === tab.id}
              onClick={() => setPeriod(tab.id)}
              className={`min-h-[38px] px-2 sm:px-4 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                period === tab.id
                  ? 'bg-white dark:bg-[#1A2B24] text-[#0D6B4E] dark:text-[#4DD0A2] shadow-xs'
                  : 'text-[#4F6158] dark:text-[#8CA397] hover:text-[#111A16] dark:hover:text-[#ECF3F0]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Period Navigation Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label="আগের সময়সীমা"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#DAE2DD] dark:border-[#243830] hover:bg-[#F3F6F4] dark:hover:bg-[#192822]"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm sm:text-base font-bold text-[#111A16] dark:text-[#ECF3F0] px-2 font-num">
            {periodTitle}
          </span>
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="পরের সময়সীমা"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#DAE2DD] dark:border-[#243830] hover:bg-[#F3F6F4] dark:hover:bg-[#192822]"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {(period === 'daily' || period === 'weekly') && (
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value || todayStr)}
            aria-label="তারিখ নির্বাচন করুন"
            className="min-h-[44px] px-3 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#DAE2DD] dark:border-[#243830] text-sm font-num text-[#111A16] dark:text-[#ECF3F0]"
          />
        )}

        {period === 'monthly' && (
          <div className="flex items-center gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              aria-label="মাস নির্বাচন"
              className="min-h-[44px] px-3 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#DAE2DD] dark:border-[#243830] text-sm text-[#111A16] dark:text-[#ECF3F0]"
            >
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                <option key={m} value={m}>
                  {getMonthNameBengali(m)}
                </option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              aria-label="বছর নির্বাচন"
              className="min-h-[44px] px-3 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#DAE2DD] dark:border-[#243830] text-sm font-num text-[#111A16] dark:text-[#ECF3F0]"
            >
              {Array.from({ length: 6 }, (_, i) => now.getFullYear() - i).map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        )}

        {period === 'yearly' && (
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            aria-label="বছর নির্বাচন"
            className="min-h-[44px] px-3 rounded-xl bg-[#F6F8F7] dark:bg-[#0E1714] border border-[#DAE2DD] dark:border-[#243830] text-sm font-num text-[#111A16] dark:text-[#ECF3F0]"
          >
            {Array.from({ length: 6 }, (_, i) => now.getFullYear() - i).map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Strict Accounting KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-4 sm:p-5">
          <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">মোট দুধ বিক্রি (আয়)</p>
          <p className="text-2xl font-bold font-num text-[#111A16] dark:text-[#ECF3F0] mt-1">
            {formatCurrency(summary.totalSalesRevenue, sym)}
          </p>
          <p className="text-xs text-[#64776D] dark:text-[#869C91] mt-1">
            {formatLiters(summary.totalLiters)} · {summary.salesCount}টি বিক্রি
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-4 sm:p-5">
          <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">আদায়কৃত নগদ</p>
          <p className="text-2xl font-bold font-num text-[#0D6B4E] dark:text-[#4DD0A2] mt-1">
            {formatCurrency(summary.totalCashCollected, sym)}
          </p>
          <p className="text-xs text-[#64776D] dark:text-[#869C91] mt-1">
            {summary.paymentsCount}টি পেমেন্ট গ্রহণ
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-4 sm:p-5">
          <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">মোট কাস্টমার বাকি</p>
          <p className="text-2xl font-bold font-num text-amber-700 dark:text-amber-400 mt-1">
            {formatCurrency(summary.allTimeOutstandingDue, sym)}
          </p>
          <p className="text-xs text-[#64776D] dark:text-[#869C91] mt-1">
            এই সময়ের ব্যবধান: {formatCurrency(summary.periodDueDelta, sym)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-4 sm:p-5">
          <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">মোট বাজার খরচ</p>
          <p className="text-2xl font-bold font-num text-rose-700 dark:text-rose-400 mt-1">
            {formatCurrency(summary.totalExpenses, sym)}
          </p>
          <p className="text-xs text-[#64776D] dark:text-[#869C91] mt-1">
            {summary.expensesCount}টি খরচের রেকর্ড
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-4 sm:p-5">
          <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">আনুমানিক লাভ / ক্ষতি</p>
          <p
            className={`text-2xl font-bold font-num mt-1 ${
              summary.estimatedProfit >= 0
                ? 'text-[#0D6B4E] dark:text-[#4DD0A2]'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {formatCurrency(summary.estimatedProfit, sym)}
          </p>
          <p className="text-xs text-[#64776D] dark:text-[#869C91] mt-1">
            বিক্রির আয় − বাজার খরচ
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-4 sm:p-5">
          <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">নগদ প্রবাহ (Cash Flow)</p>
          <p
            className={`text-2xl font-bold font-num mt-1 ${
              summary.cashFlow >= 0
                ? 'text-[#0D6B4E] dark:text-[#4DD0A2]'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {formatCurrency(summary.cashFlow, sym)}
          </p>
          <p className="text-xs text-[#64776D] dark:text-[#869C91] mt-1">
            নগদ আদায় − বাজার খরচ
          </p>
        </div>
      </div>

      {/* Daily Target Progress inside Daily Report */}
      {period === 'daily' && (
        <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-[#0D6B4E] dark:text-[#4DD0A2]" />
            <h2 className="text-sm font-bold text-[#111A16] dark:text-[#ECF3F0]">
              এই দিনের টার্গেট অগ্রগতি
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#52655B] dark:text-[#9BB0A5]">টাকার টার্গেট</span>
                <span className="font-bold font-num text-[#0D6B4E] dark:text-[#4DD0A2]">
                  {dailyTarget.revenuePercent}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#E8EFEA] dark:bg-[#1D2F28] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#0D6B4E] dark:bg-[#2CA67E]"
                  style={{ width: `${Math.min(100, dailyTarget.revenuePercent)}%` }}
                />
              </div>
              <p className="text-xs text-[#64776D] dark:text-[#869C91] font-num">
                {formatCurrency(dailyTarget.actualRevenue, sym)} / {formatCurrency(dailyTarget.revenueTarget, sym)}
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#52655B] dark:text-[#9BB0A5]">লিটারের টার্গেট</span>
                <span className="font-bold font-num text-[#0D6B4E] dark:text-[#4DD0A2]">
                  {dailyTarget.litersPercent}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#E8EFEA] dark:bg-[#1D2F28] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#248A69] dark:bg-[#4DD0A2]"
                  style={{ width: `${Math.min(100, dailyTarget.litersPercent)}%` }}
                />
              </div>
              <p className="text-xs text-[#64776D] dark:text-[#869C91] font-num">
                {formatLiters(dailyTarget.actualLiters)} / {formatLiters(dailyTarget.litersTarget)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Graphical Chart */}
      <div className="rounded-2xl bg-white dark:bg-[#131E1A] border border-[#E2E8E4] dark:border-[#1F3029] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#111A16] dark:text-[#ECF3F0]">
            {period === 'daily'
              ? 'আশেপাশের ৭ দিনের তুলনামূলক গ্রাফ'
              : period === 'weekly'
              ? 'সাপ্তাহিক বিক্রি, আদায় ও খরচ'
              : period === 'monthly'
              ? 'মাসিক দৈনিক হিসাব গ্রাফ'
              : 'বার্ষিক মাসভিত্তিক হিসাব গ্রাফ'}
          </h2>
          <p className="text-xs text-[#5A6D63] dark:text-[#8CA397]">
            সব মান সরাসরি আপনার সংরক্ষিত লেনদেন থেকে হিসাব করা হয়েছে
          </p>
        </div>

        <div className="h-[300px] w-full">
          {hasChartData ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.18)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64776D' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64776D' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatCurrency(Number(value || 0), sym),
                    name === 'sales'
                      ? 'দুধ বিক্রি'
                      : name === 'collected'
                      ? 'নগদ আদায়'
                      : 'বাজার খরচ',
                  ]}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #D8E2DC',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  formatter={(value) =>
                    value === 'sales' ? 'দুধ বিক্রি' : value === 'collected' ? 'নগদ আদায়' : 'বাজার খরচ'
                  }
                />
                <Bar dataKey="sales" fill="#0D6B4E" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="collected" fill="#2A9D8F" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="expenses" fill="#BE123C" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full rounded-xl border border-dashed border-[#CFD9D3] dark:border-[#243830] flex flex-col items-center justify-center text-center p-6 gap-2">
              <p className="text-sm font-medium text-[#2A3932] dark:text-[#C5D5CD]">
                এই সময়সীমায় কোনো লেনদেন পাওয়া যায়নি
              </p>
              <p className="text-xs text-[#64776D] dark:text-[#869C91]">
                বিক্রি, পেমেন্ট বা খরচ যুক্ত করলেই এই গ্রাফ স্বয়ংক্রিয়ভাবে তৈরি হবে।
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Accounting Rule Transparency */}
      <div className="rounded-2xl bg-[#F0F5F2] dark:bg-[#101C17] border border-[#DAE5DF] dark:border-[#1E3129] p-4 sm:p-5 text-xs text-[#3C4F46] dark:text-[#A4B9AE] leading-relaxed space-y-1">
        <p className="font-bold text-[#111A16] dark:text-[#ECF3F0]">হিসাবের নিয়মাবলি:</p>
        <p>• কাস্টমারের বকেয়া টাকা কখনো নগদ আদায় হিসেবে ধরা হয় না।</p>
        <p>• কাস্টমার পেমেন্ট নতুন বিক্রি (Revenue) হিসেবে দ্বিগুণ গণনা করা হয় না।</p>
        <p>• আনুমানিক লাভ = মোট দুধ বিক্রির আয় − মোট বাজার খরচ।</p>
        <p>• নগদ প্রবাহ (Cash Flow) = আদায়কৃত নগদ − মোট বাজার খরচ।</p>
      </div>
    </div>
  );
};
