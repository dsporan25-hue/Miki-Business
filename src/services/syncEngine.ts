import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AppSettings,
  BusinessDataSnapshot,
  Customer,
  CustomerPayment,
  DailyTarget,
  Expense,
  MilkSale,
  PendingSyncOp,
} from '../types/models';
import { mergeByNewest } from '../utils/accounting';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export async function ensureUserProfile(user: User): Promise<void> {
  const ref = doc(db, 'users', user.uid);
  const path = `users/${user.uid}`;
  try {
    const snap = await getDoc(ref);
    const displayName = (user.displayName || user.email || 'ব্যবসায়ী').slice(0, 120);
    const email = (user.email || 'user@example.com').slice(0, 254);
    const photoURL = user.photoURL ? user.photoURL.slice(0, 500) : undefined;

    if (!snap.exists()) {
      await setDoc(
        ref,
        stripUndefined({
          uid: user.uid,
          email,
          displayName,
          photoURL,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    } else {
      await updateDoc(
        ref,
        stripUndefined({
          email,
          displayName,
          photoURL,
          updatedAt: serverTimestamp(),
        }),
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function upsertSubdoc(
  uid: string,
  colName: PendingSyncOp['collection'],
  docId: string,
  payload: Record<string, unknown>,
  updateFields: string[],
): Promise<void> {
  const path =
    colName === 'config'
      ? `users/${uid}/config/settings`
      : `users/${uid}/${colName}/${docId}`;
  const ref =
    colName === 'config'
      ? doc(db, 'users', uid, 'config', 'settings')
      : doc(db, 'users', uid, colName, docId);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      const createData =
        colName === 'config'
          ? { ...stripUndefined(payload), updatedAt: serverTimestamp() }
          : { ...stripUndefined(payload), createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
      await setDoc(ref, createData);
    } else {
      const updateData: Record<string, unknown> = { updatedAt: serverTimestamp() };
      for (const field of updateFields) {
        if (payload[field] !== undefined) {
          updateData[field] = payload[field];
        }
      }
      await updateDoc(ref, updateData);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function deleteSubdoc(
  uid: string,
  colName: PendingSyncOp['collection'],
  docId: string,
): Promise<void> {
  if (colName === 'config') return;
  const path = `users/${uid}/${colName}/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, colName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function pushPendingOpsToCloud(
  uid: string,
  snapshot: BusinessDataSnapshot,
): Promise<{ remainingOps: PendingSyncOp[]; failedCount: number }> {
  const remainingOps: PendingSyncOp[] = [];
  let failedCount = 0;

  // Deduplicate by collection+docId keeping the latest op timestamp
  const latestMap = new Map<string, PendingSyncOp>();
  for (const op of snapshot.pendingOps) {
    const key = `${op.collection}:${op.docId}`;
    const prev = latestMap.get(key);
    if (!prev || op.timestampMs >= prev.timestampMs) {
      latestMap.set(key, op);
    }
  }

  for (const op of latestMap.values()) {
    try {
      if (op.action === 'delete') {
        await deleteSubdoc(uid, op.collection, op.docId);
        continue;
      }

      if (op.collection === 'config') {
        const s = snapshot.settings;
        await upsertSubdoc(
          uid,
          'config',
          'settings',
          {
            userId: uid,
            businessName: s.businessName.slice(0, 120) || 'আমার ডেইরি খামার',
            ownerName: (s.ownerName || '').slice(0, 120),
            defaultMilkPrice: s.defaultMilkPrice,
            dailyRevenueTarget: s.dailyRevenueTarget,
            dailyLitersTarget: s.dailyLitersTarget,
            currencySymbol: (s.currencySymbol || '৳').slice(0, 8),
            dateFormat: s.dateFormat,
            theme: s.theme,
            customExpenseCategories: s.customExpenseCategories.slice(0, 30),
            clientUpdatedAtMs: s.clientUpdatedAtMs,
          },
          [
            'businessName',
            'ownerName',
            'defaultMilkPrice',
            'dailyRevenueTarget',
            'dailyLitersTarget',
            'currencySymbol',
            'dateFormat',
            'theme',
            'customExpenseCategories',
            'clientUpdatedAtMs',
          ],
        );
      } else if (op.collection === 'customers') {
        const item = snapshot.customers.find((c) => c.id === op.docId);
        if (!item) continue;
        await upsertSubdoc(
          uid,
          'customers',
          item.id,
          {
            id: item.id,
            userId: uid,
            name: item.name.slice(0, 120),
            phone: item.phone ? item.phone.slice(0, 40) : '',
            address: item.address ? item.address.slice(0, 240) : '',
            notes: item.notes ? item.notes.slice(0, 500) : '',
            recordedAt: item.recordedAt.slice(0, 40),
            clientUpdatedAtMs: item.clientUpdatedAtMs,
          },
          ['name', 'phone', 'address', 'notes', 'clientUpdatedAtMs'],
        );
      } else if (op.collection === 'milkSales') {
        const item = snapshot.milkSales.find((s) => s.id === op.docId);
        if (!item) continue;
        await upsertSubdoc(
          uid,
          'milkSales',
          item.id,
          {
            id: item.id,
            userId: uid,
            customerId: item.customerId,
            customerName: item.customerName.slice(0, 120),
            quantityLiters: item.quantityLiters,
            pricePerLiter: item.pricePerLiter,
            totalAmount: item.totalAmount,
            ...(item.paymentMethod ? { paymentMethod: item.paymentMethod } : {}),
            ...(item.paidAmount !== undefined ? { paidAmount: item.paidAmount } : {}),
            ...(item.dueAmount !== undefined ? { dueAmount: item.dueAmount } : {}),
            ...(item.paymentStatus ? { paymentStatus: item.paymentStatus } : {}),
            date: item.date,
            note: item.note ? item.note.slice(0, 300) : '',
            recordedAt: item.recordedAt.slice(0, 40),
            clientUpdatedAtMs: item.clientUpdatedAtMs,
          },
          [
            'customerId',
            'customerName',
            'quantityLiters',
            'pricePerLiter',
            'totalAmount',
            'paymentMethod',
            'paidAmount',
            'dueAmount',
            'paymentStatus',
            'date',
            'note',
            'clientUpdatedAtMs',
          ],
        );
      } else if (op.collection === 'customerPayments') {
        const item = snapshot.customerPayments.find((p) => p.id === op.docId);
        if (!item) continue;
        await upsertSubdoc(
          uid,
          'customerPayments',
          item.id,
          {
            id: item.id,
            userId: uid,
            customerId: item.customerId,
            customerName: item.customerName.slice(0, 120),
            amount: item.amount,
            ...(item.sourceSaleId ? { sourceSaleId: item.sourceSaleId } : {}),
            ...(item.paymentKind ? { paymentKind: item.paymentKind } : {}),
            date: item.date,
            note: item.note ? item.note.slice(0, 300) : '',
            recordedAt: item.recordedAt.slice(0, 40),
            clientUpdatedAtMs: item.clientUpdatedAtMs,
          },
          [
            'customerId',
            'customerName',
            'amount',
            'sourceSaleId',
            'paymentKind',
            'date',
            'note',
            'clientUpdatedAtMs',
          ],
        );
      } else if (op.collection === 'expenses') {
        const item = snapshot.expenses.find((e) => e.id === op.docId);
        if (!item) continue;
        await upsertSubdoc(
          uid,
          'expenses',
          item.id,
          {
            id: item.id,
            userId: uid,
            productName: item.productName.slice(0, 140),
            category: item.category.slice(0, 60),
            quantity: item.quantity,
            unit: item.unit.slice(0, 30),
            unitPrice: item.unitPrice,
            isDirectTotal: item.isDirectTotal,
            totalAmount: item.totalAmount,
            date: item.date,
            description: item.description ? item.description.slice(0, 400) : '',
            recordedAt: item.recordedAt.slice(0, 40),
            clientUpdatedAtMs: item.clientUpdatedAtMs,
          },
          [
            'productName',
            'category',
            'quantity',
            'unit',
            'unitPrice',
            'isDirectTotal',
            'totalAmount',
            'date',
            'description',
            'clientUpdatedAtMs',
          ],
        );
      } else if (op.collection === 'dailyTargets') {
        const item = snapshot.dailyTargets.find((t) => t.id === op.docId);
        if (!item) continue;
        await upsertSubdoc(
          uid,
          'dailyTargets',
          item.id,
          {
            id: item.id,
            userId: uid,
            date: item.date,
            revenueTarget: item.revenueTarget,
            litersTarget: item.litersTarget,
            clientUpdatedAtMs: item.clientUpdatedAtMs,
          },
          ['revenueTarget', 'litersTarget', 'clientUpdatedAtMs'],
        );
      }
    } catch {
      failedCount += 1;
      remainingOps.push(op);
    }
  }

  return { remainingOps, failedCount };
}

export async function pullAndMergeFromCloud(
  uid: string,
  localSnapshot: BusinessDataSnapshot,
): Promise<BusinessDataSnapshot> {
  const pendingUpsertByCol = (colName: PendingSyncOp['collection']) =>
    new Set(
      localSnapshot.pendingOps
        .filter((o) => o.collection === colName && o.action === 'upsert')
        .map((o) => o.docId),
    );
  const pendingDeleteByCol = (colName: PendingSyncOp['collection']) =>
    new Set(
      localSnapshot.pendingOps
        .filter((o) => o.collection === colName && o.action === 'delete')
        .map((o) => o.docId),
    );

  // Pull settings
  let mergedSettings: AppSettings = localSnapshot.settings;
  try {
    const settingsSnap = await getDoc(doc(db, 'users', uid, 'config', 'settings'));
    if (settingsSnap.exists()) {
      const cloud = settingsSnap.data() as Partial<AppSettings>;
      const hasPendingSettings = pendingUpsertByCol('config').has('settings');
      const cloudMs = Number(cloud.clientUpdatedAtMs || 0);
      if (!hasPendingSettings && cloudMs >= localSnapshot.settings.clientUpdatedAtMs) {
        mergedSettings = {
          ...localSnapshot.settings,
          ...cloud,
          userId: uid,
          customExpenseCategories: Array.isArray(cloud.customExpenseCategories)
            ? cloud.customExpenseCategories
            : localSnapshot.settings.customExpenseCategories,
        };
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/config/settings`);
  }

  const fetchCollection = async <T extends { id: string; clientUpdatedAtMs: number }>(
    colName: PendingSyncOp['collection'],
    maxLimit = 500,
  ): Promise<T[]> => {
    const path = `users/${uid}/${colName}`;
    try {
      const q = query(
        collection(db, 'users', uid, colName),
        where('userId', '==', uid),
        limit(maxLimit),
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id, pendingSync: false }));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  const [cloudCustomers, cloudSales, cloudPayments, cloudExpenses, cloudTargets] =
    await Promise.all([
      fetchCollection<Customer>('customers', 500),
      fetchCollection<MilkSale>('milkSales', 1500),
      fetchCollection<CustomerPayment>('customerPayments', 1500),
      fetchCollection<Expense>('expenses', 1000),
      fetchCollection<DailyTarget>('dailyTargets', 365),
    ]);

  const customers = mergeByNewest(
    localSnapshot.customers,
    cloudCustomers,
    pendingUpsertByCol('customers'),
    pendingDeleteByCol('customers'),
  );
  const milkSales = mergeByNewest(
    localSnapshot.milkSales,
    cloudSales,
    pendingUpsertByCol('milkSales'),
    pendingDeleteByCol('milkSales'),
  );
  const customerPayments = mergeByNewest(
    localSnapshot.customerPayments,
    cloudPayments,
    pendingUpsertByCol('customerPayments'),
    pendingDeleteByCol('customerPayments'),
  );
  const expenses = mergeByNewest(
    localSnapshot.expenses,
    cloudExpenses,
    pendingUpsertByCol('expenses'),
    pendingDeleteByCol('expenses'),
  );
  const dailyTargets = mergeByNewest(
    localSnapshot.dailyTargets,
    cloudTargets,
    pendingUpsertByCol('dailyTargets'),
    pendingDeleteByCol('dailyTargets'),
  );

  return {
    settings: mergedSettings,
    customers,
    milkSales,
    customerPayments,
    expenses,
    dailyTargets,
    pendingOps: localSnapshot.pendingOps,
    lastSyncedAt: new Date().toISOString(),
  };
}
