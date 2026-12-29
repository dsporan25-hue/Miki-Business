import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut, type User } from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from '../services/firebase';
import {
  buildBackupPayload,
  createEmptySnapshot,
  getSavedWorkspaceMode,
  loadLocalSnapshot,
  parseBackupPayload,
  saveLocalSnapshot,
  saveWorkspaceMode,
} from '../services/storage';
import {
  ensureUserProfile,
  pullAndMergeFromCloud,
  pushPendingOpsToCloud,
} from '../services/syncEngine';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type {
  AppSettings,
  BusinessDataSnapshot,
  Customer,
  CustomerPayment,
  DailyTarget,
  Expense,
  MilkSale,
  PendingSyncOp,
  SalePaymentMethod,
  SyncStatus,
  UserProfile,
} from '../types/models';
import {
  calculateSaleTotal,
  createSafeId,
  resolveSalePaymentBreakdown,
  roundMoney,
} from '../utils/accounting';

const LOCAL_WORKSPACE_ID = 'local_offline_workspace';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface BusinessContextValue {
  authReady: boolean;
  user: UserProfile | null;
  isLocalMode: boolean;
  workspaceId: string | null;
  isOnline: boolean;
  syncStatus: SyncStatus;
  pendingCount: number;
  lastSyncedAt: string | null;
  syncError: string | null;
  authError: string | null;
  isSigningIn: boolean;
  settings: AppSettings;
  customers: Customer[];
  milkSales: MilkSale[];
  customerPayments: CustomerPayment[];
  expenses: Expense[];
  dailyTargets: DailyTarget[];
  toast: ToastState | null;
  dismissToast: () => void;
  showToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
  signInWithGoogle: () => Promise<void>;
  enterLocalMode: () => void;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  saveCustomer: (input: {
    id?: string;
    name: string;
    phone?: string;
    address?: string;
    notes?: string;
  }) => Customer;
  deleteCustomer: (customerId: string, deleteTransactions: boolean) => void;
  saveMilkSale: (input: {
    id?: string;
    customerId: string;
    quantityLiters: number;
    pricePerLiter: number;
    paymentMethod?: SalePaymentMethod;
    amountReceivedNow?: number;
    date: string;
    note?: string;
  }) => MilkSale | null;
  deleteMilkSale: (saleId: string) => void;
  saveCustomerPayment: (input: {
    id?: string;
    customerId: string;
    amount: number;
    date: string;
    note?: string;
  }) => CustomerPayment | null;
  deleteCustomerPayment: (paymentId: string) => void;
  saveExpense: (input: {
    id?: string;
    productName: string;
    category: string;
    quantity: number;
    unit: string;
    unitPrice: number;
    isDirectTotal: boolean;
    totalAmount: number;
    date: string;
    description?: string;
  }) => Expense;
  deleteExpense: (expenseId: string) => void;
  updateSettings: (patch: Partial<Omit<AppSettings, 'userId' | 'clientUpdatedAtMs'>>) => void;
  setDailyTargetOverride: (date: string, revenueTarget: number, litersTarget: number) => void;
  addCustomExpenseCategory: (label: string) => boolean;
  exportBackupJson: () => void;
  importBackupJson: (rawJson: string) => boolean;
}

const BusinessContext = createContext<BusinessContextValue | null>(null);

function enqueueOp(
  ops: PendingSyncOp[],
  collection: PendingSyncOp['collection'],
  docId: string,
  action: 'upsert' | 'delete',
  timestampMs: number,
): PendingSyncOp[] {
  const filtered = ops.filter((o) => !(o.collection === collection && o.docId === docId));
  return [
    ...filtered,
    {
      opId: createSafeId('op'),
      collection,
      docId,
      action,
      timestampMs,
    },
  ];
}

export const BusinessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isOnline = useOnlineStatus();
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isLocalMode, setIsLocalMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
    return getSavedWorkspaceMode() === 'local';
  });

  const [snapshot, setSnapshot] = useState<BusinessDataSnapshot>(() =>
    createEmptySnapshot(LOCAL_WORKSPACE_ID),
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('offline');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const isSyncingRef = useRef(false);
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const retryTimerRef = useRef<number | null>(null);

  const workspaceId = firebaseUser ? firebaseUser.uid : isLocalMode ? LOCAL_WORKSPACE_ID : null;

  const showToast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  // Apply light/dark theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (snapshot.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', snapshot.settings.theme === 'dark' ? '#072B59' : '#0A6ED1');
    }
  }, [snapshot.settings.theme]);

  // Startup Firestore connectivity check
  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        setIsLocalMode(false);
        saveWorkspaceMode('cloud');
        const loaded = loadLocalSnapshot(fbUser.uid, fbUser.displayName || '');
        setSnapshot(loaded);
      } else if (getSavedWorkspaceMode() === 'local' || new URLSearchParams(window.location.search).get('autostart') === '1') {
        setIsLocalMode(true);
        const loaded = loadLocalSnapshot(LOCAL_WORKSPACE_ID);
        setSnapshot(loaded);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Save snapshot whenever updated for active workspace
  const commitSnapshot = useCallback(
    (updater: (prev: BusinessDataSnapshot) => BusinessDataSnapshot) => {
      setSnapshot((prev) => {
        const next = updater(prev);
        if (workspaceId) {
          saveLocalSnapshot(workspaceId, next);
        }
        return next;
      });
    },
    [workspaceId],
  );

  // Real Cloud Sync Routine
  const syncNow = useCallback(async () => {
    if (!firebaseUser) {
      setSyncStatus('offline');
      return;
    }
    if (!navigator.onLine) {
      setSyncStatus(snapshotRef.current.pendingOps.length > 0 ? 'pending' : 'offline');
      return;
    }
    if (isSyncingRef.current) return;

    isSyncingRef.current = true;
    setSyncStatus('syncing');
    setSyncError(null);

    try {
      await ensureUserProfile(firebaseUser);
      // Step 1: Push pending local ops to cloud
      const { remainingOps, failedCount } = await pushPendingOpsToCloud(
        firebaseUser.uid,
        snapshotRef.current,
      );

      // Step 2: Pull & conflict-safe merge latest cloud data
      const snapshotWithRemaining: BusinessDataSnapshot = {
        ...snapshotRef.current,
        pendingOps: remainingOps,
      };
      const merged = await pullAndMergeFromCloud(firebaseUser.uid, snapshotWithRemaining);

      // Clear pendingSync flag on synced items
      const pendingKeys = new Set(remainingOps.map((o) => `${o.collection}:${o.docId}`));
      const cleanMerged: BusinessDataSnapshot = {
        ...merged,
        customers: merged.customers.map((c) => ({ ...c, pendingSync: pendingKeys.has(`customers:${c.id}`) })),
        milkSales: merged.milkSales.map((s) => ({ ...s, pendingSync: pendingKeys.has(`milkSales:${s.id}`) })),
        customerPayments: merged.customerPayments.map((p) => ({
          ...p,
          pendingSync: pendingKeys.has(`customerPayments:${p.id}`),
        })),
        expenses: merged.expenses.map((e) => ({ ...e, pendingSync: pendingKeys.has(`expenses:${e.id}`) })),
        dailyTargets: merged.dailyTargets.map((t) => ({
          ...t,
          pendingSync: pendingKeys.has(`dailyTargets:${t.id}`),
        })),
        pendingOps: remainingOps,
        lastSyncedAt: new Date().toISOString(),
      };

      setSnapshot(cleanMerged);
      saveLocalSnapshot(firebaseUser.uid, cleanMerged);

      if (failedCount > 0) {
        setSyncStatus('failed');
        setSyncError(`${failedCount}টি রেকর্ড সিঙ্ক করা যায়নি। পুনরায় চেষ্টা করা হবে।`);
        if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = window.setTimeout(() => {
          void syncNow();
        }, 15000);
      } else {
        setSyncStatus('synced');
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'সিঙ্ক ব্যর্থ হয়েছে';
      console.error('Sync failed:', msg);
      setSyncStatus('failed');
      setSyncError('ক্লাউড সিঙ্ক সাময়িকভাবে ব্যর্থ হয়েছে। আপনার লোকাল ডেটা নিরাপদ আছে।');
    } finally {
      isSyncingRef.current = false;
    }
  }, [firebaseUser]);

  // Initial sync after login & when reconnecting online
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      setSyncStatus(snapshot.pendingOps.length > 0 ? 'pending' : 'offline');
      return;
    }
    if (!isOnline) {
      setSyncStatus(snapshot.pendingOps.length > 0 ? 'pending' : 'offline');
      return;
    }
    void syncNow();
  }, [authReady, firebaseUser, isOnline, syncNow]);

  // Auto-sync debounced when pendingOps grow while online & signed in
  useEffect(() => {
    if (!firebaseUser || !isOnline || snapshot.pendingOps.length === 0) return;
    const timer = window.setTimeout(() => {
      void syncNow();
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [firebaseUser, isOnline, snapshot.pendingOps.length, syncNow]);

  // Cleanup retry timer
  useEffect(() => {
    return () => {
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        saveWorkspaceMode('cloud');
        setIsLocalMode(false);
        const loaded = loadLocalSnapshot(result.user.uid, result.user.displayName || '');
        setSnapshot(loaded);
        showToast('Google অ্যাকাউন্টে সফলভাবে লগইন হয়েছে');
      }
    } catch (error) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('লগইন পপআপ বন্ধ করা হয়েছে।');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('ব্রাউজার পপআপ ব্লক করেছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।');
      } else if (code === 'auth/network-request-failed') {
        setAuthError('ইন্টারনেট সংযোগ নেই। অফলাইন মোডে কাজ চালিয়ে যেতে পারেন।');
      } else {
        setAuthError('Google লগইন ব্যর্থ হয়েছে। Firebase কনফিগারেশন ও ইন্টারনেট যাচাই করুন।');
      }
    } finally {
      setIsSigningIn(false);
    }
  }, [showToast]);

  const enterLocalMode = useCallback(() => {
    setIsLocalMode(true);
    saveWorkspaceMode('local');
    const loaded = loadLocalSnapshot(LOCAL_WORKSPACE_ID);
    setSnapshot(loaded);
    setSyncStatus('offline');
    showToast('অফলাইন (লোকাল মোড) চালু হয়েছে', 'info');
  }, [showToast]);

  const signOut = useCallback(async () => {
    if (firebaseUser) {
      await firebaseSignOut(auth);
      showToast('অ্যাকাউন্ট থেকে লগআউট সম্পন্ন হয়েছে', 'info');
    }
    setFirebaseUser(null);
    setIsLocalMode(false);
    saveWorkspaceMode(null);
    setSyncStatus('offline');
    setSyncError(null);
  }, [firebaseUser, showToast]);

  // ---------- Mutations ----------
  const saveCustomer: BusinessContextValue['saveCustomer'] = useCallback(
    (input) => {
      const uid = workspaceId || LOCAL_WORKSPACE_ID;
      const now = Date.now();
      const id = input.id || createSafeId('cust');
      const existing = snapshotRef.current.customers.find((c) => c.id === id);
      const record: Customer = {
        id,
        userId: uid,
        name: input.name.trim().slice(0, 120),
        phone: (input.phone || '').trim().slice(0, 40),
        address: (input.address || '').trim().slice(0, 240),
        notes: (input.notes || '').trim().slice(0, 500),
        recordedAt: existing?.recordedAt || new Date().toISOString(),
        clientUpdatedAtMs: now,
        pendingSync: Boolean(firebaseUser),
      };

      commitSnapshot((prev) => ({
        ...prev,
        customers: existing
          ? prev.customers.map((c) => (c.id === id ? record : c))
          : [record, ...prev.customers],
        milkSales: existing && existing.name !== record.name
          ? prev.milkSales.map((s) => (s.customerId === id ? { ...s, customerName: record.name } : s))
          : prev.milkSales,
        customerPayments: existing && existing.name !== record.name
          ? prev.customerPayments.map((p) => (p.customerId === id ? { ...p, customerName: record.name } : p))
          : prev.customerPayments,
        pendingOps: enqueueOp(prev.pendingOps, 'customers', id, 'upsert', now),
      }));

      setSyncStatus((prev) => (firebaseUser && isOnline ? 'pending' : prev));
      showToast(existing ? 'কাস্টমারের তথ্য আপডেট হয়েছে' : 'নতুন কাস্টমার যুক্ত হয়েছে');
      return record;
    },
    [commitSnapshot, firebaseUser, isOnline, showToast, workspaceId],
  );

  const deleteCustomer = useCallback(
    (customerId: string, deleteTransactions: boolean) => {
      const now = Date.now();
      commitSnapshot((prev) => {
        let ops = enqueueOp(prev.pendingOps, 'customers', customerId, 'delete', now);
        let milkSales = prev.milkSales;
        let customerPayments = prev.customerPayments;

        if (deleteTransactions) {
          for (const s of prev.milkSales) {
            if (s.customerId === customerId) {
              ops = enqueueOp(ops, 'milkSales', s.id, 'delete', now);
            }
          }
          for (const p of prev.customerPayments) {
            if (p.customerId === customerId) {
              ops = enqueueOp(ops, 'customerPayments', p.id, 'delete', now);
            }
          }
          milkSales = prev.milkSales.filter((s) => s.customerId !== customerId);
          customerPayments = prev.customerPayments.filter((p) => p.customerId !== customerId);
        }

        return {
          ...prev,
          customers: prev.customers.filter((c) => c.id !== customerId),
          milkSales,
          customerPayments,
          pendingOps: ops,
        };
      });
      showToast('কাস্টমার মুছে ফেলা হয়েছে', 'info');
    },
    [commitSnapshot, showToast],
  );

  const saveMilkSale: BusinessContextValue['saveMilkSale'] = useCallback(
    (input) => {
      const uid = workspaceId || LOCAL_WORKSPACE_ID;
      const customer = snapshotRef.current.customers.find((c) => c.id === input.customerId);
      if (!customer) return null;

      const qty = Number(input.quantityLiters);
      const price = Number(input.pricePerLiter);
      const total = calculateSaleTotal(qty, price);
      if (qty <= 0 || price <= 0 || total <= 0) return null;

      const method: SalePaymentMethod = input.paymentMethod === 'cash' ? 'cash' : 'due';
      const receivedInput =
        method === 'cash' ? total : Number(input.amountReceivedNow ?? 0);
      const breakdown = resolveSalePaymentBreakdown(total, method, receivedInput);
      if (!breakdown.valid) {
        showToast(breakdown.error || 'সঠিক জমার পরিমাণ লিখুন', 'error');
        return null;
      }

      const now = Date.now();
      const id = input.id || createSafeId('sale');
      const existing = snapshotRef.current.milkSales.find((s) => s.id === id);

      const record: MilkSale = {
        id,
        userId: uid,
        customerId: customer.id,
        customerName: customer.name,
        quantityLiters: Math.round(qty * 1000) / 1000,
        pricePerLiter: roundMoney(price),
        totalAmount: total,
        paymentMethod: breakdown.paymentMethod,
        paidAmount: breakdown.paidAmount,
        dueAmount: breakdown.dueAmount,
        paymentStatus: breakdown.paymentStatus,
        date: input.date,
        note: (input.note || '').trim().slice(0, 300),
        recordedAt: existing?.recordedAt || new Date().toISOString(),
        clientUpdatedAtMs: now,
        pendingSync: Boolean(firebaseUser),
      };

      // Deterministic linked initial payment ID prevents duplicate cash entries on edits or syncs
      const linkedPaymentId = `pay_init_${id}`;

      commitSnapshot((prev) => {
        let ops = enqueueOp(prev.pendingOps, 'milkSales', id, 'upsert', now);
        let payments = prev.customerPayments;

        // Find existing linked payment by deterministic ID or sourceSaleId
        const existingLinked = payments.find(
          (p) => p.id === linkedPaymentId || p.sourceSaleId === id,
        );

        if (breakdown.paidAmount > 0) {
          const paymentRecord: CustomerPayment = {
            id: existingLinked?.id || linkedPaymentId,
            userId: uid,
            customerId: customer.id,
            customerName: customer.name,
            amount: breakdown.paidAmount,
            sourceSaleId: id,
            paymentKind: breakdown.paymentMethod === 'cash' ? 'sale_cash' : 'sale_initial',
            date: input.date,
            note:
              breakdown.paymentMethod === 'cash'
                ? 'নগদ দুধ বিক্রি (সম্পূর্ণ পরিশোধ)'
                : 'বিক্রির সময় জমা',
            recordedAt: existingLinked?.recordedAt || record.recordedAt,
            clientUpdatedAtMs: now,
            pendingSync: Boolean(firebaseUser),
          };
          payments = existingLinked
            ? payments.map((p) => (p.id === existingLinked.id ? paymentRecord : p))
            : [paymentRecord, ...payments];
          ops = enqueueOp(ops, 'customerPayments', paymentRecord.id, 'upsert', now);
        } else if (existingLinked) {
          // Switched to Due with 0 paid now — remove only the linked initial payment, never standalone due_collection
          payments = payments.filter((p) => p.id !== existingLinked.id);
          ops = enqueueOp(ops, 'customerPayments', existingLinked.id, 'delete', now);
        }

        return {
          ...prev,
          milkSales: existing
            ? prev.milkSales.map((s) => (s.id === id ? record : s))
            : [record, ...prev.milkSales],
          customerPayments: payments,
          pendingOps: ops,
        };
      });

      setSyncStatus((prev) => (firebaseUser && isOnline ? 'pending' : prev));
      showToast(
        existing
          ? 'দুধ বিক্রির হিসাব আপডেট হয়েছে'
          : breakdown.paymentMethod === 'cash'
          ? 'নগদ দুধ বিক্রি সংরক্ষণ করা হয়েছে'
          : 'বাকিতে দুধ বিক্রি সংরক্ষণ করা হয়েছে',
      );
      return record;
    },
    [commitSnapshot, firebaseUser, isOnline, showToast, workspaceId],
  );

  const deleteMilkSale = useCallback(
    (saleId: string) => {
      const now = Date.now();
      commitSnapshot((prev) => {
        let ops = enqueueOp(prev.pendingOps, 'milkSales', saleId, 'delete', now);
        // Remove any auto-linked initial/cash payment for this sale so no phantom cash remains
        const linkedPayments = prev.customerPayments.filter(
          (p) => p.sourceSaleId === saleId || p.id === `pay_init_${saleId}`,
        );
        for (const lp of linkedPayments) {
          ops = enqueueOp(ops, 'customerPayments', lp.id, 'delete', now);
        }
        const linkedIds = new Set(linkedPayments.map((lp) => lp.id));
        return {
          ...prev,
          milkSales: prev.milkSales.filter((s) => s.id !== saleId),
          customerPayments: prev.customerPayments.filter((p) => !linkedIds.has(p.id)),
          pendingOps: ops,
        };
      });
      showToast('বিক্রির রেকর্ড মুছে ফেলা হয়েছে', 'info');
    },
    [commitSnapshot, showToast],
  );

  const saveCustomerPayment: BusinessContextValue['saveCustomerPayment'] = useCallback(
    (input) => {
      const uid = workspaceId || LOCAL_WORKSPACE_ID;
      const customer = snapshotRef.current.customers.find((c) => c.id === input.customerId);
      if (!customer) return null;

      const amount = roundMoney(Number(input.amount));
      if (amount <= 0) return null;

      const now = Date.now();
      const id = input.id || createSafeId('pay');
      const existing = snapshotRef.current.customerPayments.find((p) => p.id === id);

      const record: CustomerPayment = {
        id,
        userId: uid,
        customerId: customer.id,
        customerName: customer.name,
        amount,
        ...(existing?.sourceSaleId ? { sourceSaleId: existing.sourceSaleId } : {}),
        paymentKind: existing?.paymentKind || 'due_collection',
        date: input.date,
        note: (input.note || '').trim().slice(0, 300),
        recordedAt: existing?.recordedAt || new Date().toISOString(),
        clientUpdatedAtMs: now,
        pendingSync: Boolean(firebaseUser),
      };

      commitSnapshot((prev) => ({
        ...prev,
        customerPayments: existing
          ? prev.customerPayments.map((p) => (p.id === id ? record : p))
          : [record, ...prev.customerPayments],
        pendingOps: enqueueOp(prev.pendingOps, 'customerPayments', id, 'upsert', now),
      }));

      setSyncStatus((prev) => (firebaseUser && isOnline ? 'pending' : prev));
      showToast(existing ? 'পেমেন্ট আপডেট হয়েছে' : 'বাকি পেমেন্ট গ্রহণ সংরক্ষণ করা হয়েছে');
      return record;
    },
    [commitSnapshot, firebaseUser, isOnline, showToast, workspaceId],
  );

  const deleteCustomerPayment = useCallback(
    (paymentId: string) => {
      const now = Date.now();
      commitSnapshot((prev) => ({
        ...prev,
        customerPayments: prev.customerPayments.filter((p) => p.id !== paymentId),
        pendingOps: enqueueOp(prev.pendingOps, 'customerPayments', paymentId, 'delete', now),
      }));
      showToast('পেমেন্ট রেকর্ড মুছে ফেলা হয়েছে', 'info');
    },
    [commitSnapshot, showToast],
  );

  const saveExpense: BusinessContextValue['saveExpense'] = useCallback(
    (input) => {
      const uid = workspaceId || LOCAL_WORKSPACE_ID;
      const now = Date.now();
      const id = input.id || createSafeId('exp');
      const existing = snapshotRef.current.expenses.find((e) => e.id === id);

      const record: Expense = {
        id,
        userId: uid,
        productName: input.productName.trim().slice(0, 140),
        category: input.category.trim().slice(0, 60),
        quantity: Number(input.quantity) > 0 ? Number(input.quantity) : 1,
        unit: input.unit.trim().slice(0, 30) || 'পিস',
        unitPrice: roundMoney(Math.max(0, Number(input.unitPrice) || 0)),
        isDirectTotal: Boolean(input.isDirectTotal),
        totalAmount: roundMoney(Number(input.totalAmount)),
        date: input.date,
        description: (input.description || '').trim().slice(0, 400),
        recordedAt: existing?.recordedAt || new Date().toISOString(),
        clientUpdatedAtMs: now,
        pendingSync: Boolean(firebaseUser),
      };

      commitSnapshot((prev) => ({
        ...prev,
        expenses: existing
          ? prev.expenses.map((e) => (e.id === id ? record : e))
          : [record, ...prev.expenses],
        pendingOps: enqueueOp(prev.pendingOps, 'expenses', id, 'upsert', now),
      }));

      setSyncStatus((prev) => (firebaseUser && isOnline ? 'pending' : prev));
      showToast(existing ? 'খরচের হিসাব আপডেট হয়েছে' : 'বাজার খরচ সংরক্ষণ করা হয়েছে');
      return record;
    },
    [commitSnapshot, firebaseUser, isOnline, showToast, workspaceId],
  );

  const deleteExpense = useCallback(
    (expenseId: string) => {
      const now = Date.now();
      commitSnapshot((prev) => ({
        ...prev,
        expenses: prev.expenses.filter((e) => e.id !== expenseId),
        pendingOps: enqueueOp(prev.pendingOps, 'expenses', expenseId, 'delete', now),
      }));
      showToast('খরচের রেকর্ড মুছে ফেলা হয়েছে', 'info');
    },
    [commitSnapshot, showToast],
  );

  const updateSettings: BusinessContextValue['updateSettings'] = useCallback(
    (patch) => {
      const now = Date.now();
      commitSnapshot((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...patch,
          clientUpdatedAtMs: now,
        },
        pendingOps: enqueueOp(prev.pendingOps, 'config', 'settings', 'upsert', now),
      }));
      setSyncStatus((prev) => (firebaseUser && isOnline ? 'pending' : prev));
    },
    [commitSnapshot, firebaseUser, isOnline],
  );

  const setDailyTargetOverride = useCallback(
    (date: string, revenueTarget: number, litersTarget: number) => {
      const uid = workspaceId || LOCAL_WORKSPACE_ID;
      const now = Date.now();
      const id = `target_${date}`;
      const record: DailyTarget = {
        id,
        userId: uid,
        date,
        revenueTarget: roundMoney(Math.max(0, revenueTarget)),
        litersTarget: Math.max(0, Math.round(litersTarget * 100) / 100),
        clientUpdatedAtMs: now,
        pendingSync: Boolean(firebaseUser),
      };

      commitSnapshot((prev) => {
        const exists = prev.dailyTargets.some((t) => t.id === id);
        return {
          ...prev,
          dailyTargets: exists
            ? prev.dailyTargets.map((t) => (t.id === id ? record : t))
            : [record, ...prev.dailyTargets],
          pendingOps: enqueueOp(prev.pendingOps, 'dailyTargets', id, 'upsert', now),
        };
      });
      showToast('দৈনিক টার্গেট আপডেট হয়েছে');
    },
    [commitSnapshot, firebaseUser, showToast, workspaceId],
  );

  const addCustomExpenseCategory = useCallback(
    (rawLabel: string): boolean => {
      const label = rawLabel.trim().slice(0, 60);
      if (!label) return false;
      const current = snapshotRef.current.settings.customExpenseCategories;
      if (current.length >= 30) {
        showToast('সর্বোচ্চ ৩০টি কাস্টম ক্যাটাগরি যোগ করা যাবে', 'error');
        return false;
      }
      if (current.includes(label)) {
        showToast('এই ক্যাটাগরি ইতিমধ্যেই আছে', 'info');
        return false;
      }
      updateSettings({ customExpenseCategories: [...current, label] });
      showToast(`"${label}" ক্যাটাগরি যোগ হয়েছে`);
      return true;
    },
    [showToast, updateSettings],
  );

  const exportBackupJson = useCallback(() => {
    const payload = buildBackupPayload(snapshotRef.current);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `milk-business-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('ব্যাকআপ ফাইল ডাউনলোড হয়েছে');
  }, [showToast]);

  const importBackupJson = useCallback(
    (rawJson: string): boolean => {
      const uid = workspaceId || LOCAL_WORKSPACE_ID;
      const parsed = parseBackupPayload(rawJson, uid);
      if (!parsed) {
        showToast('সঠিক ব্যাকআপ JSON ফাইল নির্বাচন করুন', 'error');
        return false;
      }
      const now = Date.now();
      let ops: PendingSyncOp[] = [];
      ops = enqueueOp(ops, 'config', 'settings', 'upsert', now);
      for (const c of parsed.customers) ops = enqueueOp(ops, 'customers', c.id, 'upsert', now);
      for (const s of parsed.milkSales) ops = enqueueOp(ops, 'milkSales', s.id, 'upsert', now);
      for (const p of parsed.customerPayments) {
        ops = enqueueOp(ops, 'customerPayments', p.id, 'upsert', now);
      }
      for (const e of parsed.expenses) ops = enqueueOp(ops, 'expenses', e.id, 'upsert', now);
      for (const t of parsed.dailyTargets) ops = enqueueOp(ops, 'dailyTargets', t.id, 'upsert', now);

      const restored: BusinessDataSnapshot = { ...parsed, pendingOps: ops };
      setSnapshot(restored);
      saveLocalSnapshot(uid, restored);
      showToast('ব্যাকআপ ডেটা সফলভাবে রিস্টোর হয়েছে');
      return true;
    },
    [showToast, workspaceId],
  );

  const userProfile: UserProfile | null = useMemo(() => {
    if (!firebaseUser) return null;
    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      displayName: firebaseUser.displayName || firebaseUser.email || 'ব্যবসায়ী',
      photoURL: firebaseUser.photoURL || undefined,
    };
  }, [firebaseUser]);

  const value: BusinessContextValue = {
    authReady,
    user: userProfile,
    isLocalMode,
    workspaceId,
    isOnline,
    syncStatus,
    pendingCount: snapshot.pendingOps.length,
    lastSyncedAt: snapshot.lastSyncedAt,
    syncError,
    authError,
    isSigningIn,
    settings: snapshot.settings,
    customers: snapshot.customers,
    milkSales: snapshot.milkSales,
    customerPayments: snapshot.customerPayments,
    expenses: snapshot.expenses,
    dailyTargets: snapshot.dailyTargets,
    toast,
    dismissToast,
    showToast,
    signInWithGoogle,
    enterLocalMode,
    signOut,
    syncNow,
    saveCustomer,
    deleteCustomer,
    saveMilkSale,
    deleteMilkSale,
    saveCustomerPayment,
    deleteCustomerPayment,
    saveExpense,
    deleteExpense,
    updateSettings,
    setDailyTargetOverride,
    addCustomExpenseCategory,
    exportBackupJson,
    importBackupJson,
  };

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
};

export function useBusiness(): BusinessContextValue {
  const ctx = useContext(BusinessContext);
  if (!ctx) {
    throw new Error('useBusiness must be used within BusinessProvider');
  }
  return ctx;
}
