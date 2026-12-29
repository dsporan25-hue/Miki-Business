import type { AppSettings, BusinessDataSnapshot, ExportBackupPayload } from '../types/models';

const STORAGE_PREFIX = 'milk_hisab_v1_';
const ACTIVE_MODE_KEY = 'milk_hisab_active_mode';

export function createDefaultSettings(userId: string, ownerName = ''): AppSettings {
  return {
    userId,
    businessName: 'আমার ডেইরি খামার',
    ownerName,
    defaultMilkPrice: 80,
    dailyRevenueTarget: 5500,
    dailyLitersTarget: 50,
    currencySymbol: '৳',
    dateFormat: 'DD/MM/YYYY',
    theme: 'light',
    customExpenseCategories: [],
    clientUpdatedAtMs: Date.now(),
  };
}

export function createEmptySnapshot(userId: string, ownerName = ''): BusinessDataSnapshot {
  return {
    settings: createDefaultSettings(userId, ownerName),
    customers: [],
    milkSales: [],
    customerPayments: [],
    expenses: [],
    dailyTargets: [],
    pendingOps: [],
    lastSyncedAt: null,
  };
}

function getStorageKey(workspaceId: string): string {
  return `${STORAGE_PREFIX}${workspaceId}`;
}

export function getSavedWorkspaceMode(): 'local' | 'cloud' | null {
  try {
    const val = localStorage.getItem(ACTIVE_MODE_KEY);
    if (val === 'local' || val === 'cloud') return val;
    return null;
  } catch {
    return null;
  }
}

export function saveWorkspaceMode(mode: 'local' | 'cloud' | null): void {
  try {
    if (mode === null) {
      localStorage.removeItem(ACTIVE_MODE_KEY);
    } else {
      localStorage.setItem(ACTIVE_MODE_KEY, mode);
    }
  } catch {
    // ignore storage quota failure silently
  }
}

export function loadLocalSnapshot(workspaceId: string, ownerName = ''): BusinessDataSnapshot {
  try {
    const raw = localStorage.getItem(getStorageKey(workspaceId));
    if (!raw) return createEmptySnapshot(workspaceId, ownerName);
    const parsed = JSON.parse(raw) as Partial<BusinessDataSnapshot>;
    const defaults = createDefaultSettings(workspaceId, ownerName);
    return {
      settings: {
        ...defaults,
        ...(parsed.settings || {}),
        userId: workspaceId,
        customExpenseCategories: Array.isArray(parsed.settings?.customExpenseCategories)
          ? parsed.settings.customExpenseCategories
          : [],
      },
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      milkSales: Array.isArray(parsed.milkSales) ? parsed.milkSales : [],
      customerPayments: Array.isArray(parsed.customerPayments) ? parsed.customerPayments : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      dailyTargets: Array.isArray(parsed.dailyTargets) ? parsed.dailyTargets : [],
      pendingOps: Array.isArray(parsed.pendingOps) ? parsed.pendingOps : [],
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
    };
  } catch {
    return createEmptySnapshot(workspaceId, ownerName);
  }
}

export function saveLocalSnapshot(workspaceId: string, snapshot: BusinessDataSnapshot): void {
  try {
    localStorage.setItem(getStorageKey(workspaceId), JSON.stringify(snapshot));
  } catch (err) {
    console.error('Failed to save local snapshot:', err);
  }
}

export function buildBackupPayload(snapshot: BusinessDataSnapshot): ExportBackupPayload {
  return {
    app: 'Milk Business হিসাব',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: {
      settings: snapshot.settings,
      customers: snapshot.customers,
      milkSales: snapshot.milkSales,
      customerPayments: snapshot.customerPayments,
      expenses: snapshot.expenses,
      dailyTargets: snapshot.dailyTargets,
      lastSyncedAt: snapshot.lastSyncedAt,
    },
  };
}

export function parseBackupPayload(rawJson: string, targetUserId: string): BusinessDataSnapshot | null {
  try {
    const parsed = JSON.parse(rawJson) as Partial<ExportBackupPayload>;
    if (parsed.app !== 'Milk Business হিসাব' || !parsed.data) return null;
    const d = parsed.data;
    const defaults = createDefaultSettings(targetUserId);
    const now = Date.now();
    return {
      settings: {
        ...defaults,
        ...(d.settings || {}),
        userId: targetUserId,
        clientUpdatedAtMs: now,
      },
      customers: (Array.isArray(d.customers) ? d.customers : []).map((c) => ({
        ...c,
        userId: targetUserId,
        clientUpdatedAtMs: c.clientUpdatedAtMs || now,
        pendingSync: true,
      })),
      milkSales: (Array.isArray(d.milkSales) ? d.milkSales : []).map((s) => ({
        ...s,
        userId: targetUserId,
        clientUpdatedAtMs: s.clientUpdatedAtMs || now,
        pendingSync: true,
      })),
      customerPayments: (Array.isArray(d.customerPayments) ? d.customerPayments : []).map((p) => ({
        ...p,
        userId: targetUserId,
        clientUpdatedAtMs: p.clientUpdatedAtMs || now,
        pendingSync: true,
      })),
      expenses: (Array.isArray(d.expenses) ? d.expenses : []).map((e) => ({
        ...e,
        userId: targetUserId,
        clientUpdatedAtMs: e.clientUpdatedAtMs || now,
        pendingSync: true,
      })),
      dailyTargets: (Array.isArray(d.dailyTargets) ? d.dailyTargets : []).map((t) => ({
        ...t,
        userId: targetUserId,
        clientUpdatedAtMs: t.clientUpdatedAtMs || now,
        pendingSync: true,
      })),
      pendingOps: [],
      lastSyncedAt: null,
    };
  } catch {
    return null;
  }
}
