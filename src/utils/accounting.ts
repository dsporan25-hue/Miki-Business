import type {
  ChartPoint,
  Customer,
  CustomerAccountSummary,
  CustomerPayment,
  DailyTarget,
  DateFormatOption,
  Expense,
  LedgerEntry,
  MilkSale,
  PeriodSummary,
  SalePaymentMethod,
  SalePaymentStatus,
  SummaryPeriod,
  TargetProgress,
  UnifiedTransactionItem,
} from '../types/models';
import { DEFAULT_EXPENSE_CATEGORIES } from '../types/models';

const BENGALI_MONTHS = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
];

const BENGALI_WEEKDAYS = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function roundLiters(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 1000) / 1000;
}

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

export function shiftLocalDate(dateStr: string, days: number): string {
  const dt = parseLocalDate(dateStr);
  dt.setDate(dt.getDate() + days);
  return getLocalDateString(dt);
}

export function getWeekBounds(dateStr: string): { start: string; end: string } {
  const dt = parseLocalDate(dateStr);
  // Saturday start is common in Bangladesh, or Monday ISO. Use Saturday (6) as day 0.
  const dayOfWeek = dt.getDay(); // 0=Sun..6=Sat
  const offsetToSaturday = (dayOfWeek + 1) % 7;
  const startDt = new Date(dt);
  startDt.setDate(dt.getDate() - offsetToSaturday);
  const endDt = new Date(startDt);
  endDt.setDate(startDt.getDate() + 6);
  return {
    start: getLocalDateString(startDt),
    end: getLocalDateString(endDt),
  };
}

export function formatCurrency(amount: number, symbol = '৳'): string {
  const rounded = roundMoney(amount);
  const abs = Math.abs(rounded);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return rounded < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
}

export function formatLiters(liters: number): string {
  const rounded = roundLiters(liters);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: rounded % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 2,
  }).format(rounded);
  return `${formatted} লিটার`;
}

export function formatDisplayDate(dateStr: string, format: DateFormatOption = 'DD/MM/YYYY'): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-');
  if (format === 'YYYY-MM-DD') return `${y}-${m}-${d}`;
  if (format === 'DD MMM YYYY') {
    const monthIndex = Math.max(0, Math.min(11, Number(m) - 1));
    return `${Number(d)} ${BENGALI_MONTHS[monthIndex]} ${y}`;
  }
  return `${d}/${m}/${y}`;
}

export function formatTimeFromISO(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString('bn-BD', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function calculateSaleTotal(quantityLiters: number, pricePerLiter: number): number {
  if (!Number.isFinite(quantityLiters) || !Number.isFinite(pricePerLiter)) return 0;
  if (quantityLiters <= 0 || pricePerLiter <= 0) return 0;
  return roundMoney(quantityLiters * pricePerLiter);
}

export interface SalePaymentBreakdown {
  paymentMethod: SalePaymentMethod;
  paidAmount: number;
  dueAmount: number;
  paymentStatus: SalePaymentStatus;
  valid: boolean;
  error?: string;
}

/**
 * Computes and strictly validates Cash vs Due sale payment breakdown.
 * Cash => paid = total, due = 0, status = 'paid'.
 * Due  => 0 <= amountReceivedNow <= total, due = total - paid.
 */
export function resolveSalePaymentBreakdown(
  totalAmount: number,
  paymentMethod: SalePaymentMethod,
  rawAmountReceivedNow: number,
): SalePaymentBreakdown {
  const total = roundMoney(Math.max(0, totalAmount));
  if (paymentMethod === 'cash') {
    return {
      paymentMethod: 'cash',
      paidAmount: total,
      dueAmount: 0,
      paymentStatus: 'paid',
      valid: true,
    };
  }

  const received = Number.isFinite(rawAmountReceivedNow) ? roundMoney(rawAmountReceivedNow) : 0;
  if (received < 0) {
    return {
      paymentMethod: 'due',
      paidAmount: 0,
      dueAmount: total,
      paymentStatus: 'due',
      valid: false,
      error: 'জমা দেওয়ার পরিমাণ শূন্যের কম হতে পারবে না।',
    };
  }
  if (received > total) {
    return {
      paymentMethod: 'due',
      paidAmount: total,
      dueAmount: 0,
      paymentStatus: 'paid',
      valid: false,
      error: 'জমা দেওয়ার পরিমাণ মোট বিলের বেশি হতে পারবে না।',
    };
  }

  const dueAmount = roundMoney(total - received);
  const paymentStatus: SalePaymentStatus =
    dueAmount === 0 ? 'paid' : received > 0 ? 'partial' : 'due';

  return {
    paymentMethod: 'due',
    paidAmount: received,
    dueAmount,
    paymentStatus,
    valid: true,
  };
}

export function getPaymentMethodLabel(method?: SalePaymentMethod): string {
  if (method === 'cash') return 'নগদ';
  if (method === 'due') return 'বাকি';
  return 'হিসাব';
}

export function getPaymentStatusLabel(status?: SalePaymentStatus): string {
  if (status === 'paid') return 'পরিশোধিত';
  if (status === 'partial') return 'আংশিক জমা';
  if (status === 'due') return 'বাকি';
  return '';
}

export function calculateExpenseTotal(
  quantity: number,
  unitPrice: number,
  isDirectTotal: boolean,
  directTotal: number,
): number {
  if (isDirectTotal) {
    if (!Number.isFinite(directTotal) || directTotal <= 0) return 0;
    return roundMoney(directTotal);
  }
  if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice)) return 0;
  if (quantity <= 0 || unitPrice <= 0) return 0;
  return roundMoney(quantity * unitPrice);
}

export function getExpenseCategoryLabel(categoryId: string): string {
  const found = DEFAULT_EXPENSE_CATEGORIES.find((c) => c.id === categoryId);
  return found ? found.label : categoryId;
}

export function calculateCustomerAccountSummary(
  customer: Customer,
  milkSales: MilkSale[],
  customerPayments: CustomerPayment[],
): CustomerAccountSummary {
  const sales = milkSales.filter((s) => s.customerId === customer.id);
  const payments = customerPayments.filter((p) => p.customerId === customer.id);

  const totalLiters = roundLiters(sales.reduce((sum, s) => sum + s.quantityLiters, 0));
  const totalBill = roundMoney(sales.reduce((sum, s) => sum + s.totalAmount, 0));
  const totalPaid = roundMoney(payments.reduce((sum, p) => sum + p.amount, 0));
  const outstandingDue = roundMoney(totalBill - totalPaid);

  const allDates = [
    ...sales.map((s) => s.date),
    ...payments.map((p) => p.date),
  ].sort();

  return {
    customer,
    totalLiters,
    totalBill,
    totalPaid,
    outstandingDue,
    salesCount: sales.length,
    paymentsCount: payments.length,
    lastActivityDate: allDates.length > 0 ? allDates[allDates.length - 1] : null,
  };
}

export function buildCustomerLedger(
  customerId: string,
  milkSales: MilkSale[],
  customerPayments: CustomerPayment[],
): LedgerEntry[] {
  const entries: LedgerEntry[] = [];

  const linkedSaleIds = new Set(milkSales.filter((s) => s.customerId === customerId).map((s) => s.id));

  for (const sale of milkSales) {
    if (sale.customerId !== customerId) continue;
    const methodLabel = sale.paymentMethod ? ` · ${getPaymentMethodLabel(sale.paymentMethod)}` : '';
    entries.push({
      id: `sale-${sale.id}`,
      kind: 'sale',
      date: sale.date,
      recordedAt: sale.recordedAt,
      title: `দুধ বিক্রি · ${roundLiters(sale.quantityLiters)} লিটার`,
      subtitle: `${formatCurrency(sale.pricePerLiter)}/লিটার${methodLabel}${sale.note ? ` · ${sale.note}` : ''}`,
      amount: sale.totalAmount,
      quantityLiters: sale.quantityLiters,
      pricePerLiter: sale.pricePerLiter,
      paymentMethod: sale.paymentMethod,
      paymentStatus: sale.paymentStatus,
      paidAmount: sale.paidAmount,
      dueAmount: sale.dueAmount,
      sale,
    });
  }

  for (const payment of customerPayments) {
    if (payment.customerId !== customerId) continue;
    // Skip redundant auto-linked sale payment rows when parent sale is already displayed
    if (payment.sourceSaleId && linkedSaleIds.has(payment.sourceSaleId)) continue;
    const isDueCollection = payment.paymentKind === 'due_collection' || !payment.sourceSaleId;
    entries.push({
      id: `pay-${payment.id}`,
      kind: 'payment',
      date: payment.date,
      recordedAt: payment.recordedAt,
      title: isDueCollection ? 'বাকি আদায় (পেমেন্ট গ্রহণ)' : 'পেমেন্ট গ্রহণ',
      subtitle: payment.note ? payment.note : 'নগদ / পরিশোধিত',
      amount: payment.amount,
      paymentKind: payment.paymentKind,
      payment,
    });
  }

  return entries.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.recordedAt.localeCompare(a.recordedAt);
  });
}

export function calculatePeriodSummary(
  milkSales: MilkSale[],
  customerPayments: CustomerPayment[],
  expenses: Expense[],
  startDate: string,
  endDate: string,
): PeriodSummary {
  const inRange = (d: string) => d >= startDate && d <= endDate;

  const periodSales = milkSales.filter((s) => inRange(s.date));
  const periodPayments = customerPayments.filter((p) => inRange(p.date));
  const periodExpenses = expenses.filter((e) => inRange(e.date));

  const totalLiters = roundLiters(periodSales.reduce((sum, s) => sum + s.quantityLiters, 0));
  const totalSalesRevenue = roundMoney(periodSales.reduce((sum, s) => sum + s.totalAmount, 0));
  const totalCashCollected = roundMoney(periodPayments.reduce((sum, p) => sum + p.amount, 0));
  const totalExpenses = roundMoney(periodExpenses.reduce((sum, e) => sum + e.totalAmount, 0));

  const allTimeSales = roundMoney(milkSales.reduce((sum, s) => sum + s.totalAmount, 0));
  const allTimePayments = roundMoney(customerPayments.reduce((sum, p) => sum + p.amount, 0));

  return {
    totalLiters,
    totalSalesRevenue,
    totalCashCollected,
    totalExpenses,
    estimatedProfit: roundMoney(totalSalesRevenue - totalExpenses),
    cashFlow: roundMoney(totalCashCollected - totalExpenses),
    periodDueDelta: roundMoney(totalSalesRevenue - totalCashCollected),
    allTimeOutstandingDue: roundMoney(allTimeSales - allTimePayments),
    salesCount: periodSales.length,
    paymentsCount: periodPayments.length,
    expensesCount: periodExpenses.length,
  };
}

export function calculateTargetProgress(
  dateStr: string,
  milkSales: MilkSale[],
  defaultRevenueTarget: number,
  defaultLitersTarget: number,
  dailyTargets: DailyTarget[] = [],
): TargetProgress {
  const override = dailyTargets.find((t) => t.date === dateStr);
  const revenueTarget = override ? override.revenueTarget : defaultRevenueTarget;
  const litersTarget = override ? override.litersTarget : defaultLitersTarget;

  const daySales = milkSales.filter((s) => s.date === dateStr);
  const actualRevenue = roundMoney(daySales.reduce((sum, s) => sum + s.totalAmount, 0));
  const actualLiters = roundLiters(daySales.reduce((sum, s) => sum + s.quantityLiters, 0));

  const remainingRevenue = roundMoney(Math.max(0, revenueTarget - actualRevenue));
  const remainingLiters = roundLiters(Math.max(0, litersTarget - actualLiters));

  const revenuePercent = revenueTarget > 0 ? roundMoney((actualRevenue / revenueTarget) * 100) : 0;
  const litersPercent = litersTarget > 0 ? roundMoney((actualLiters / litersTarget) * 100) : 0;

  return {
    revenueTarget,
    actualRevenue,
    remainingRevenue,
    revenuePercent,
    litersTarget,
    actualLiters,
    remainingLiters,
    litersPercent,
  };
}

export function buildDailyChartData(
  anchorDate: string,
  milkSales: MilkSale[],
  customerPayments: CustomerPayment[],
  expenses: Expense[],
  daysCount = 7,
): ChartPoint[] {
  const points: ChartPoint[] = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const dateStr = shiftLocalDate(anchorDate, -i);
    const dt = parseLocalDate(dateStr);
    const sales = roundMoney(
      milkSales.filter((s) => s.date === dateStr).reduce((sum, s) => sum + s.totalAmount, 0),
    );
    const liters = roundLiters(
      milkSales.filter((s) => s.date === dateStr).reduce((sum, s) => sum + s.quantityLiters, 0),
    );
    const collected = roundMoney(
      customerPayments.filter((p) => p.date === dateStr).reduce((sum, p) => sum + p.amount, 0),
    );
    const exp = roundMoney(
      expenses.filter((e) => e.date === dateStr).reduce((sum, e) => sum + e.totalAmount, 0),
    );
    points.push({
      key: dateStr,
      label: `${dt.getDate()} ${BENGALI_WEEKDAYS[dt.getDay()]}`,
      sales,
      collected,
      expenses: exp,
      profit: roundMoney(sales - exp),
      liters,
    });
  }
  return points;
}

export function buildWeeklyChartData(
  anchorDate: string,
  milkSales: MilkSale[],
  customerPayments: CustomerPayment[],
  expenses: Expense[],
): ChartPoint[] {
  const { start } = getWeekBounds(anchorDate);
  const points: ChartPoint[] = [];
  for (let i = 0; i < 7; i++) {
    const dateStr = shiftLocalDate(start, i);
    const dt = parseLocalDate(dateStr);
    const sales = roundMoney(
      milkSales.filter((s) => s.date === dateStr).reduce((sum, s) => sum + s.totalAmount, 0),
    );
    const liters = roundLiters(
      milkSales.filter((s) => s.date === dateStr).reduce((sum, s) => sum + s.quantityLiters, 0),
    );
    const collected = roundMoney(
      customerPayments.filter((p) => p.date === dateStr).reduce((sum, p) => sum + p.amount, 0),
    );
    const exp = roundMoney(
      expenses.filter((e) => e.date === dateStr).reduce((sum, e) => sum + e.totalAmount, 0),
    );
    points.push({
      key: dateStr,
      label: `${BENGALI_WEEKDAYS[dt.getDay()]} ${dt.getDate()}`,
      sales,
      collected,
      expenses: exp,
      profit: roundMoney(sales - exp),
      liters,
    });
  }
  return points;
}

export function buildMonthlyChartData(
  year: number,
  month: number, // 1..12
  milkSales: MilkSale[],
  customerPayments: CustomerPayment[],
  expenses: Expense[],
): ChartPoint[] {
  const daysInMonth = new Date(year, month, 0).getDate();
  const monthPad = String(month).padStart(2, '0');
  const points: ChartPoint[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${monthPad}-${String(d).padStart(2, '0')}`;
    const sales = roundMoney(
      milkSales.filter((s) => s.date === dateStr).reduce((sum, s) => sum + s.totalAmount, 0),
    );
    const liters = roundLiters(
      milkSales.filter((s) => s.date === dateStr).reduce((sum, s) => sum + s.quantityLiters, 0),
    );
    const collected = roundMoney(
      customerPayments.filter((p) => p.date === dateStr).reduce((sum, p) => sum + p.amount, 0),
    );
    const exp = roundMoney(
      expenses.filter((e) => e.date === dateStr).reduce((sum, e) => sum + e.totalAmount, 0),
    );
    points.push({
      key: dateStr,
      label: `${d}`,
      sales,
      collected,
      expenses: exp,
      profit: roundMoney(sales - exp),
      liters,
    });
  }
  return points;
}

export function buildYearlyChartData(
  year: number,
  milkSales: MilkSale[],
  customerPayments: CustomerPayment[],
  expenses: Expense[],
): ChartPoint[] {
  const points: ChartPoint[] = [];
  for (let m = 1; m <= 12; m++) {
    const prefix = `${year}-${String(m).padStart(2, '0')}`;
    const sales = roundMoney(
      milkSales.filter((s) => s.date.startsWith(prefix)).reduce((sum, s) => sum + s.totalAmount, 0),
    );
    const liters = roundLiters(
      milkSales.filter((s) => s.date.startsWith(prefix)).reduce((sum, s) => sum + s.quantityLiters, 0),
    );
    const collected = roundMoney(
      customerPayments.filter((p) => p.date.startsWith(prefix)).reduce((sum, p) => sum + p.amount, 0),
    );
    const exp = roundMoney(
      expenses.filter((e) => e.date.startsWith(prefix)).reduce((sum, e) => sum + e.totalAmount, 0),
    );
    points.push({
      key: prefix,
      label: BENGALI_MONTHS[m - 1],
      sales,
      collected,
      expenses: exp,
      profit: roundMoney(sales - exp),
      liters,
    });
  }
  return points;
}

export function createSafeId(prefix: string): string {
  const ts = Date.now().toString(36);
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${ts}_${rand}`;
}

export function mergeByNewest<T extends { id: string; clientUpdatedAtMs: number }>(
  localItems: T[],
  cloudItems: T[],
  pendingUpsertIds: Set<string>,
  pendingDeleteIds: Set<string>,
): T[] {
  const map = new Map<string, T>();

  for (const item of cloudItems) {
    if (pendingDeleteIds.has(item.id)) continue;
    map.set(item.id, item);
  }

  for (const local of localItems) {
    if (pendingDeleteIds.has(local.id)) continue;
    const cloud = map.get(local.id);
    if (!cloud) {
      map.set(local.id, local);
    } else if (pendingUpsertIds.has(local.id) && local.clientUpdatedAtMs >= cloud.clientUpdatedAtMs) {
      map.set(local.id, local);
    } else if (local.clientUpdatedAtMs > cloud.clientUpdatedAtMs) {
      map.set(local.id, local);
    }
  }

  return Array.from(map.values());
}

export function getMonthNameBengali(month: number): string {
  return BENGALI_MONTHS[Math.max(0, Math.min(11, month - 1))];
}

const BENGALI_MONTHS_FULL = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export function getBengaliFullDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-');
  const idx = Math.max(0, Math.min(11, Number(m) - 1));
  return `${Number(d)} ${BENGALI_MONTHS_FULL[idx]} ${y}`;
}

/**
 * Computes percentage change vs previous period.
 * Returns null when previous <= 0 so UI never invents fake percentages.
 */
export function calculatePercentChange(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous <= 0) {
    return null;
  }
  return Math.round(((current - previous) / previous) * 100);
}

export interface BusinessSummaryData {
  totalSales: number;
  totalExpenses: number;
  estimatedProfit: number;
  salesDeltaPercent: number | null;
  expensesDeltaPercent: number | null;
  profitDeltaPercent: number | null;
  chartPoints: ChartPoint[];
}

export function buildBusinessSummaryData(
  period: SummaryPeriod,
  milkSales: MilkSale[],
  customerPayments: CustomerPayment[],
  expenses: Expense[],
  todayStr: string,
): BusinessSummaryData {
  const dt = parseLocalDate(todayStr);
  const year = dt.getFullYear();
  const month = dt.getMonth() + 1;

  let curStart = todayStr;
  let curEnd = todayStr;
  let prevStart = shiftLocalDate(todayStr, -1);
  let prevEnd = prevStart;
  let chartPoints: ChartPoint[] = [];

  if (period === 'today') {
    curStart = todayStr;
    curEnd = todayStr;
    prevStart = shiftLocalDate(todayStr, -1);
    prevEnd = prevStart;
    chartPoints = buildDailyChartData(todayStr, milkSales, customerPayments, expenses, 7);
  } else if (period === 'week') {
    const bounds = getWeekBounds(todayStr);
    curStart = bounds.start;
    curEnd = bounds.end;
    prevStart = shiftLocalDate(bounds.start, -7);
    prevEnd = shiftLocalDate(bounds.end, -7);
    chartPoints = buildWeeklyChartData(todayStr, milkSales, customerPayments, expenses);
  } else if (period === 'month') {
    const monthPad = String(month).padStart(2, '0');
    const lastDay = new Date(year, month, 0).getDate();
    curStart = `${year}-${monthPad}-01`;
    curEnd = `${year}-${monthPad}-${String(lastDay).padStart(2, '0')}`;

    const prevMonthDate = new Date(year, month - 2, 1);
    const py = prevMonthDate.getFullYear();
    const pm = prevMonthDate.getMonth() + 1;
    const prevLastDay = new Date(py, pm, 0).getDate();
    prevStart = `${py}-${String(pm).padStart(2, '0')}-01`;
    prevEnd = `${py}-${String(pm).padStart(2, '0')}-${String(prevLastDay).padStart(2, '0')}`;

    chartPoints = buildMonthlyChartData(year, month, milkSales, customerPayments, expenses);
  } else {
    curStart = `${year}-01-01`;
    curEnd = `${year}-12-31`;
    prevStart = `${year - 1}-01-01`;
    prevEnd = `${year - 1}-12-31`;
    chartPoints = buildYearlyChartData(year, milkSales, customerPayments, expenses);
  }

  const cur = calculatePeriodSummary(milkSales, customerPayments, expenses, curStart, curEnd);
  const prev = calculatePeriodSummary(milkSales, customerPayments, expenses, prevStart, prevEnd);

  return {
    totalSales: cur.totalSalesRevenue,
    totalExpenses: cur.totalExpenses,
    estimatedProfit: cur.estimatedProfit,
    salesDeltaPercent: calculatePercentChange(cur.totalSalesRevenue, prev.totalSalesRevenue),
    expensesDeltaPercent: calculatePercentChange(cur.totalExpenses, prev.totalExpenses),
    profitDeltaPercent: calculatePercentChange(cur.estimatedProfit, prev.estimatedProfit),
    chartPoints,
  };
}

export function buildUnifiedActivityList(
  milkSales: MilkSale[],
  customerPayments: CustomerPayment[],
  expenses: Expense[],
): UnifiedTransactionItem[] {
  const items: UnifiedTransactionItem[] = [];

  const existingSaleIds = new Set(milkSales.map((s) => s.id));

  for (const sale of milkSales) {
    const methodSuffix =
      sale.paymentMethod === 'cash'
        ? ' (নগদ)'
        : sale.paymentMethod === 'due'
        ? ' (বাকি)'
        : '';
    items.push({
      id: `sale-${sale.id}`,
      kind: 'sale',
      date: sale.date,
      recordedAt: sale.recordedAt,
      title: `${sale.customerName} - ${roundLiters(sale.quantityLiters)} লিটার দুধ বিক্রি${methodSuffix}`,
      subtitle: `${formatCurrency(sale.pricePerLiter)}/লিটার${sale.note ? ` · ${sale.note}` : ''}`,
      amount: sale.totalAmount,
      isIncome: true,
      paymentMethod: sale.paymentMethod,
      paymentStatus: sale.paymentStatus,
      paidAmount: sale.paidAmount,
      dueAmount: sale.dueAmount,
      sale,
    });
  }

  for (const payment of customerPayments) {
    // Do not duplicate auto-linked upfront/cash payment rows alongside their parent sale row
    if (payment.sourceSaleId && existingSaleIds.has(payment.sourceSaleId)) continue;
    items.push({
      id: `pay-${payment.id}`,
      kind: 'payment',
      date: payment.date,
      recordedAt: payment.recordedAt,
      title: `${payment.customerName} - বাকি জমা দিয়েছে`,
      subtitle: payment.note ? payment.note : 'পেমেন্ট গ্রহণ',
      amount: payment.amount,
      isIncome: true,
      payment,
    });
  }

  for (const expense of expenses) {
    const qtyPart =
      expense.isDirectTotal && expense.quantity > 0
        ? ` - ${expense.quantity} ${expense.unit}`
        : expense.quantity > 0
        ? ` - ${expense.quantity} ${expense.unit}`
        : '';
    items.push({
      id: `exp-${expense.id}`,
      kind: 'expense',
      date: expense.date,
      recordedAt: expense.recordedAt,
      title: `${expense.productName}${qtyPart}`,
      subtitle: `${getExpenseCategoryLabel(expense.category)}${expense.description ? ` · ${expense.description}` : ''}`,
      amount: expense.totalAmount,
      isIncome: false,
      expense,
    });
  }

  return items.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.recordedAt.localeCompare(a.recordedAt);
  });
}

export function formatActivityTimestamp(
  dateStr: string,
  recordedAt: string,
  todayStr: string,
  dateFormat: DateFormatOption = 'DD/MM/YYYY',
): string {
  const timeStr = recordedAt ? formatTimeFromISO(recordedAt) : '';
  if (dateStr === todayStr) {
    return timeStr ? `আজ, ${timeStr}` : 'আজ';
  }
  const yesterdayStr = shiftLocalDate(todayStr, -1);
  if (dateStr === yesterdayStr) {
    return timeStr ? `গতকাল, ${timeStr}` : 'গতকাল';
  }
  const formatted = formatDisplayDate(dateStr, dateFormat);
  return timeStr ? `${formatted}, ${timeStr}` : formatted;
}

