export type DateFormatOption = 'DD/MM/YYYY' | 'YYYY-MM-DD' | 'DD MMM YYYY';
export type ThemeMode = 'light' | 'dark';
export type SyncStatus = 'offline' | 'pending' | 'syncing' | 'synced' | 'failed';
export type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type SalePaymentMethod = 'cash' | 'due';
export type SalePaymentStatus = 'paid' | 'partial' | 'due';
export type PaymentKind = 'sale_cash' | 'sale_initial' | 'due_collection';
export type AppTab =
  | 'dashboard'
  | 'sales'
  | 'customers'
  | 'transactions'
  | 'expenses'
  | 'reports'
  | 'settings'
  | 'info';

export type SummaryPeriod = 'today' | 'week' | 'month' | 'year';

export interface UnifiedTransactionItem {
  id: string;
  kind: 'sale' | 'payment' | 'expense';
  date: string;
  recordedAt: string;
  title: string;
  subtitle: string;
  amount: number;
  isIncome: boolean;
  paymentMethod?: SalePaymentMethod;
  paymentStatus?: SalePaymentStatus;
  paidAmount?: number;
  dueAmount?: number;
  sale?: MilkSale;
  payment?: CustomerPayment;
  expense?: Expense;
}

export type ExpenseCategoryId =
  | 'animal_feed'
  | 'bhushi'
  | 'khoi'
  | 'boot'
  | 'oil'
  | 'medicine'
  | 'transport'
  | 'other'
  | string;

export interface ExpenseCategoryOption {
  id: string;
  label: string;
  isCustom?: boolean;
}

export const DEFAULT_EXPENSE_CATEGORIES: ExpenseCategoryOption[] = [
  { id: 'animal_feed', label: 'পশু খাদ্য (Feed)' },
  { id: 'bhushi', label: 'ভূষি' },
  { id: 'khoi', label: 'খৈল / খৈ' },
  { id: 'boot', label: 'বুট / ছোলা' },
  { id: 'oil', label: 'তেল' },
  { id: 'medicine', label: 'ওষুধ ও চিকিৎসা' },
  { id: 'transport', label: 'পরিবহন' },
  { id: 'other', label: 'অন্যান্য খরচ' },
];

export const DEFAULT_UNITS: string[] = [
  'কেজি',
  'লিটার',
  'বস্তা',
  'পিস',
  'প্যাকেট',
  'বোতল',
  'বান্ডিল',
  'ট্রিপ',
];

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
}

export interface AppSettings {
  userId: string;
  businessName: string;
  ownerName: string;
  defaultMilkPrice: number;
  dailyRevenueTarget: number;
  dailyLitersTarget: number;
  currencySymbol: string;
  dateFormat: DateFormatOption;
  theme: ThemeMode;
  customExpenseCategories: string[];
  clientUpdatedAtMs: number;
}

export interface Customer {
  id: string;
  userId: string;
  name: string;
  phone?: string;
  address?: string;
  notes?: string;
  recordedAt: string;
  clientUpdatedAtMs: number;
  pendingSync?: boolean;
}

export interface MilkSale {
  id: string;
  userId: string;
  customerId: string;
  customerName: string;
  quantityLiters: number;
  pricePerLiter: number;
  totalAmount: number;
  paymentMethod?: SalePaymentMethod; // 'cash' | 'due'
  paidAmount?: number; // paid at time of sale (totalAmount for cash, 0..totalAmount for due)
  dueAmount?: number; // remaining due at time of sale (0 for cash, totalAmount - paidAmount for due)
  paymentStatus?: SalePaymentStatus; // 'paid' | 'partial' | 'due'
  date: string; // YYYY-MM-DD local timezone
  note?: string;
  recordedAt: string; // ISO audit creation timestamp
  clientUpdatedAtMs: number;
  pendingSync?: boolean;
}

export interface CustomerPayment {
  id: string;
  userId: string;
  customerId: string;
  customerName: string;
  amount: number;
  sourceSaleId?: string; // links initial upfront payment / cash sale payment to prevent double counting
  paymentKind?: PaymentKind; // 'sale_cash' | 'sale_initial' | 'due_collection'
  date: string; // YYYY-MM-DD local timezone
  note?: string;
  recordedAt: string;
  clientUpdatedAtMs: number;
  pendingSync?: boolean;
}

export interface Expense {
  id: string;
  userId: string;
  productName: string;
  category: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  isDirectTotal: boolean;
  totalAmount: number;
  date: string; // YYYY-MM-DD local timezone
  description?: string;
  recordedAt: string;
  clientUpdatedAtMs: number;
  pendingSync?: boolean;
}

export interface DailyTarget {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  revenueTarget: number;
  litersTarget: number;
  clientUpdatedAtMs: number;
  pendingSync?: boolean;
}

export interface CustomerAccountSummary {
  customer: Customer;
  totalLiters: number;
  totalBill: number;
  totalPaid: number;
  outstandingDue: number;
  salesCount: number;
  paymentsCount: number;
  lastActivityDate: string | null;
}

export interface LedgerEntry {
  id: string;
  kind: 'sale' | 'payment';
  date: string;
  recordedAt: string;
  title: string;
  subtitle: string;
  amount: number;
  quantityLiters?: number;
  pricePerLiter?: number;
  paymentMethod?: SalePaymentMethod;
  paymentStatus?: SalePaymentStatus;
  paidAmount?: number;
  dueAmount?: number;
  paymentKind?: PaymentKind;
  sale?: MilkSale;
  payment?: CustomerPayment;
}

export interface PeriodSummary {
  totalLiters: number;
  totalSalesRevenue: number;
  totalCashCollected: number;
  totalExpenses: number;
  estimatedProfit: number; // Sales Revenue - Expenses
  cashFlow: number; // Cash Collected - Expenses
  periodDueDelta: number; // Sales Revenue in period - Cash Collected in period
  allTimeOutstandingDue: number; // Total all-time sales - Total all-time payments
  salesCount: number;
  paymentsCount: number;
  expensesCount: number;
}

export interface TargetProgress {
  revenueTarget: number;
  actualRevenue: number;
  remainingRevenue: number;
  revenuePercent: number;
  litersTarget: number;
  actualLiters: number;
  remainingLiters: number;
  litersPercent: number;
}

export interface ChartPoint {
  key: string;
  label: string;
  sales: number;
  collected: number;
  expenses: number;
  profit: number;
  liters: number;
}

export interface PendingSyncOp {
  opId: string;
  collection: 'config' | 'customers' | 'milkSales' | 'customerPayments' | 'expenses' | 'dailyTargets';
  docId: string;
  action: 'upsert' | 'delete';
  timestampMs: number;
}

export interface BusinessDataSnapshot {
  settings: AppSettings;
  customers: Customer[];
  milkSales: MilkSale[];
  customerPayments: CustomerPayment[];
  expenses: Expense[];
  dailyTargets: DailyTarget[];
  pendingOps: PendingSyncOp[];
  lastSyncedAt: string | null;
}

export interface ExportBackupPayload {
  app: 'Milk Business হিসাব';
  version: 1;
  exportedAt: string;
  data: Omit<BusinessDataSnapshot, 'pendingOps'>;
}
