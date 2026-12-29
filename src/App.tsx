import React, { useCallback, useEffect, useState } from 'react';
import {
  Home,
  BarChart3,
  Users,
  ArrowLeftRight,
  Info,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BusinessProvider, useBusiness } from './context/BusinessContext';
import { AuthScreen } from './components/AuthScreen';
import { CowMilkHeader } from './components/CowMilkHeader';
import { DashboardView } from './components/DashboardView';
import { MilkSalesView } from './components/MilkSalesView';
import { ExpensesView } from './components/ExpensesView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { TransactionsView } from './components/TransactionsView';
import { InfoView } from './components/InfoView';
import { SaleFormModal } from './components/SaleFormModal';
import { PaymentFormModal } from './components/PaymentFormModal';
import { CustomerFormModal } from './components/CustomerFormModal';
import { ExpenseFormModal } from './components/ExpenseFormModal';
import { ProfileModal } from './components/ProfileModal';
import { SecurityPrivacyModal } from './components/SecurityPrivacyModal';
import { AppUpdateModal } from './components/AppUpdateModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { APP_INFO, getConfiguredGithubRepo } from './config/appInfo';
import { checkLatestGithubRelease, type UpdateCheckResult } from './services/appUpdate';
import type { AppTab, Customer, CustomerPayment, Expense, MilkSale } from './types/models';

const MOBILE_NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'হোম', icon: Home },
  { id: 'reports', label: 'রিপোর্ট', icon: BarChart3 },
  { id: 'customers', label: 'গ্রাহক', icon: Users },
  { id: 'transactions', label: 'লেনদেন', icon: ArrowLeftRight },
  { id: 'info', label: 'তথ্য', icon: Info },
];

const AppShell: React.FC = () => {
  const { authReady, workspaceId, pendingCount, isOnline, toast, dismissToast, signOut } =
    useBusiness();
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');

  // Shared CRUD modal states
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [saleDefaultCustomerId, setSaleDefaultCustomerId] = useState<string | undefined>();
  const [editingSale, setEditingSale] = useState<MilkSale | null>(null);

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentDefaultCustomerId, setPaymentDefaultCustomerId] = useState<string | undefined>();
  const [editingPayment, setEditingPayment] = useState<CustomerPayment | null>(null);

  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  // Profile Menu Modals
  const [profileOpen, setProfileOpen] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [appUpdateOpen, setAppUpdateOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  // Real GitHub Releases update state (never shows fake update badge)
  const [githubRepo, setGithubRepo] = useState<string>(() => getConfiguredGithubRepo());
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);

  const runUpdateCheck = useCallback(
    async (repoOverride?: string) => {
      const targetRepo = (repoOverride ?? githubRepo).trim();
      setIsCheckingUpdate(true);
      try {
        const res = await checkLatestGithubRelease(targetRepo);
        setUpdateResult(res);
      } finally {
        setIsCheckingUpdate(false);
      }
    },
    [githubRepo],
  );

  // Check GitHub Releases automatically ONLY when online AND repo is configured
  useEffect(() => {
    if (!workspaceId || !isOnline || !githubRepo) return;
    void runUpdateCheck(githubRepo);
  }, [workspaceId, isOnline, githubRepo, runUpdateCheck]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EFF5FC] dark:bg-[#081322]">
        <p className="text-sm font-medium text-[#476382] dark:text-[#96B2D0]">লোড হচ্ছে...</p>
      </div>
    );
  }

  if (!workspaceId) {
    return <AuthScreen />;
  }

  const openNewSale = (customerId?: string) => {
    setEditingSale(null);
    setSaleDefaultCustomerId(customerId);
    setSaleModalOpen(true);
  };

  const openEditSale = (sale: MilkSale) => {
    setEditingSale(sale);
    setSaleDefaultCustomerId(sale.customerId);
    setSaleModalOpen(true);
  };

  const openNewPayment = (customerId?: string) => {
    setEditingPayment(null);
    setPaymentDefaultCustomerId(customerId);
    setPaymentModalOpen(true);
  };

  const openEditPayment = (payment: CustomerPayment) => {
    setEditingPayment(payment);
    setPaymentDefaultCustomerId(payment.customerId);
    setPaymentModalOpen(true);
  };

  const openNewCustomer = () => {
    setEditingCustomer(null);
    setCustomerModalOpen(true);
  };

  const openEditCustomer = (customer: Customer) => {
    setEditingCustomer(customer);
    setCustomerModalOpen(true);
  };

  const openNewExpense = () => {
    setEditingExpense(null);
    setExpenseModalOpen(true);
  };

  const openEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setExpenseModalOpen(true);
  };

  const handleNavigate = (tab: AppTab) => {
    setActiveTab(tab === 'sales' ? 'customers' : tab);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const hasUpdate = Boolean(updateResult?.hasUpdate);

  return (
    <div className="min-h-screen bg-[#EFF5FC] dark:bg-[#081322] text-[#0F2540] dark:text-[#EAF2FC] flex flex-col">
      {/* Cow & Milk Theme Header + Desktop Sub-Nav */}
      <CowMilkHeader
        activeTab={activeTab}
        onNavigate={handleNavigate}
        updateResult={updateResult}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenAppUpdate={() => setAppUpdateOpen(true)}
        onOpenSecurity={() => setSecurityOpen(true)}
        onRequestLogout={() => setLogoutConfirmOpen(true)}
        isDashboard={activeTab === 'dashboard'}
      />

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-5 lg:px-8 py-4 md:py-6 pb-28 md:pb-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            onNavigate={handleNavigate}
            onQuickAddSale={() => openNewSale()}
            onQuickAddPayment={() => openNewPayment()}
            onQuickAddExpense={openNewExpense}
            onQuickAddCustomer={openNewCustomer}
          />
        )}
        {(activeTab === 'customers' || activeTab === 'sales') && (
          <MilkSalesView
            onOpenNewCustomer={openNewCustomer}
            onEditCustomer={openEditCustomer}
            onOpenAddSale={openNewSale}
            onEditSale={openEditSale}
            onOpenAddPayment={openNewPayment}
            onEditPayment={openEditPayment}
          />
        )}
        {activeTab === 'transactions' && (
          <TransactionsView
            onOpenAddSale={() => openNewSale()}
            onEditSale={openEditSale}
            onOpenAddPayment={() => openNewPayment()}
            onEditPayment={openEditPayment}
            onOpenAddExpense={openNewExpense}
            onEditExpense={openEditExpense}
          />
        )}
        {activeTab === 'expenses' && (
          <ExpensesView
            onOpenAddExpense={openNewExpense}
            onEditExpense={openEditExpense}
          />
        )}
        {activeTab === 'reports' && <ReportsView />}
        {activeTab === 'settings' && <SettingsView />}
        {activeTab === 'info' && (
          <InfoView
            updateResult={updateResult}
            githubRepo={githubRepo}
            onOpenAppUpdate={() => setAppUpdateOpen(true)}
            onOpenSecurity={() => setSecurityOpen(true)}
          />
        )}

        {/* Subtle App Footer on Desktop */}
        <footer className="hidden md:flex items-center justify-center gap-3 pt-8 pb-2 text-xs text-[#5B7591] dark:text-[#7E98B5]">
          <span className="w-14 h-px bg-[#C7D7EA] dark:bg-[#1E3552]" />
          <span>
            © {APP_INFO.year} {APP_INFO.developerName} | Version {APP_INFO.version}
          </span>
          <span className="w-14 h-px bg-[#C7D7EA] dark:bg-[#1E3552]" />
        </footer>
      </main>

      {/* Mobile Bottom Navigation Bar — Deep Navy matching reference image */}
      <nav
        aria-label="মোবাইল নেভিগেশন"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-[#0B2C5D] dark:bg-[#061836] border-t border-white/10 shadow-[0_-4px_14px_rgba(6,24,54,0.22)]"
      >
        <div className="h-[60px] grid grid-cols-5 items-center">
          {MOBILE_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              activeTab === item.id || (item.id === 'customers' && activeTab === 'sales');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative h-full min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[#FFD644]' : 'text-white/85 hover:text-white'
                }`}
              >
                <span className="relative">
                  <Icon className="w-5 h-5" />
                  {item.id === 'info' && hasUpdate && (
                    <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[#EF4444] ring-2 ring-[#0B2C5D]" />
                  )}
                </span>
                <span className="text-[11px] font-semibold leading-tight pb-0.5 truncate max-w-full px-1">
                  {item.label}
                </span>
                {active && (
                  <span className="absolute bottom-0 inset-x-3 h-[3px] rounded-t-full bg-[#FFD644]" />
                )}
              </button>
            );
          })}
        </div>
        <div className="h-[18px] bg-[#071F44] dark:bg-[#041126] flex items-center justify-center text-[10px] text-white/75 tracking-wide">
          © {APP_INFO.year} {APP_INFO.developerName} | Version {APP_INFO.version}
        </div>
      </nav>

      {/* Shared In-App Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-24 md:bottom-6 right-4 md:right-6 left-4 md:left-auto z-50 md:max-w-sm rounded-xl px-4 py-3 shadow-lg flex items-center justify-between gap-3 text-sm font-medium ${
            toast.tone === 'error'
              ? 'bg-rose-700 text-white'
              : toast.tone === 'info'
              ? 'bg-[#102A4B] text-white'
              : 'bg-[#0E8A38] text-white'
          }`}
        >
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="বার্তা বন্ধ করুন"
            className="p-1 rounded-lg hover:bg-white/15 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Shared Accounting CRUD Modals */}
      <SaleFormModal
        open={saleModalOpen}
        onClose={() => setSaleModalOpen(false)}
        defaultCustomerId={saleDefaultCustomerId}
        editingSale={editingSale}
        onRequestNewCustomer={openNewCustomer}
      />
      <PaymentFormModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        defaultCustomerId={paymentDefaultCustomerId}
        editingPayment={editingPayment}
        onRequestNewCustomer={openNewCustomer}
      />
      <CustomerFormModal
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        editingCustomer={editingCustomer}
      />
      <ExpenseFormModal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        editingExpense={editingExpense}
      />

      {/* Profile Menu Modals */}
      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onOpenSettings={() => handleNavigate('settings')}
      />
      <SecurityPrivacyModal open={securityOpen} onClose={() => setSecurityOpen(false)} />
      <AppUpdateModal
        open={appUpdateOpen}
        onClose={() => setAppUpdateOpen(false)}
        githubRepo={githubRepo}
        onSaveGithubRepo={setGithubRepo}
        updateResult={updateResult}
        isChecking={isCheckingUpdate}
        onCheckUpdate={runUpdateCheck}
      />
      <ConfirmDialog
        open={logoutConfirmOpen}
        onClose={() => setLogoutConfirmOpen(false)}
        onConfirm={() => void signOut()}
        title="লগআউট করবেন?"
        description={
          pendingCount > 0
            ? `আপনার ${pendingCount}টি রেকর্ড এখনো ক্লাউডে সিঙ্ক হয়নি। সেগুলো এই ডিভাইসে সংরক্ষিত থাকবে। তবুও লগআউট করতে চান?`
            : 'লগআউট করলে পুনরায় Google দিয়ে লগইন করে আপনার সব হিসাব ফিরে পাবেন।'
        }
        confirmLabel="হ্যাঁ, লগআউট করুন"
      />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <BusinessProvider>
        <AppShell />
      </BusinessProvider>
    </ErrorBoundary>
  );
}
