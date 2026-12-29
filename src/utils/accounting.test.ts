import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCustomerLedger,
  calculateCustomerAccountSummary,
  calculateExpenseTotal,
  calculatePeriodSummary,
  calculateSaleTotal,
  calculateTargetProgress,
  mergeByNewest,
} from './accounting';
import type { Customer, CustomerPayment, Expense, MilkSale } from '../types/models';

const customerRahim: Customer = {
  id: 'cust_rahim',
  userId: 'user_1',
  name: 'Rahim',
  recordedAt: '2026-12-29T06:00:00.000Z',
  clientUpdatedAtMs: 1000,
};

const sales: MilkSale[] = [
  {
    id: 'sale_1',
    userId: 'user_1',
    customerId: 'cust_rahim',
    customerName: 'Rahim',
    quantityLiters: 5,
    pricePerLiter: 80,
    totalAmount: 400,
    date: '2026-12-29',
    recordedAt: '2026-12-29T07:00:00.000Z',
    clientUpdatedAtMs: 1100,
  },
  {
    id: 'sale_2',
    userId: 'user_1',
    customerId: 'cust_rahim',
    customerName: 'Rahim',
    quantityLiters: 2,
    pricePerLiter: 80,
    totalAmount: 160,
    date: '2026-12-29',
    recordedAt: '2026-12-29T16:00:00.000Z',
    clientUpdatedAtMs: 1200,
  },
];

const payments: CustomerPayment[] = [
  {
    id: 'pay_1',
    userId: 'user_1',
    customerId: 'cust_rahim',
    customerName: 'Rahim',
    amount: 300,
    date: '2026-12-29',
    recordedAt: '2026-12-29T18:00:00.000Z',
    clientUpdatedAtMs: 1300,
  },
];

const expenses: Expense[] = [
  {
    id: 'exp_1',
    userId: 'user_1',
    productName: 'ভূষি',
    category: 'bhushi',
    quantity: 55,
    unit: 'কেজি',
    unitPrice: 0,
    isDirectTotal: true,
    totalAmount: 720,
    date: '2026-12-29',
    recordedAt: '2026-12-29T09:00:00.000Z',
    clientUpdatedAtMs: 1400,
  },
];

test('milk sale total calculation matches quantity x price', () => {
  assert.equal(calculateSaleTotal(5, 80), 400);
  assert.equal(calculateSaleTotal(2.5, 85), 212.5);
  assert.equal(calculateSaleTotal(0, 80), 0);
  assert.equal(calculateSaleTotal(-3, 80), 0);
});

test('expense total supports both unit multiplication and direct total', () => {
  assert.equal(calculateExpenseTotal(10, 60, false, 0), 600);
  assert.equal(calculateExpenseTotal(55, 0, true, 720), 720);
  assert.equal(calculateExpenseTotal(0, 100, false, 0), 0);
});

test('customer summary preserves multiple sales and partial payment due', () => {
  const summary = calculateCustomerAccountSummary(customerRahim, sales, payments);
  assert.equal(summary.totalLiters, 7);
  assert.equal(summary.totalBill, 560);
  assert.equal(summary.totalPaid, 300);
  assert.equal(summary.outstandingDue, 260);
  assert.equal(summary.salesCount, 2);
  assert.equal(summary.paymentsCount, 1);
});

test('period summary separates sales revenue, cash collected, profit, and cash flow', () => {
  const report = calculatePeriodSummary(sales, payments, expenses, '2026-12-29', '2026-12-29');
  assert.equal(report.totalSalesRevenue, 560);
  assert.equal(report.totalCashCollected, 300);
  assert.equal(report.totalExpenses, 720);
  assert.equal(report.estimatedProfit, -160);
  assert.equal(report.cashFlow, -420);
  assert.equal(report.allTimeOutstandingDue, 260);
});

test('daily target progress calculates exact percentage and remaining values', () => {
  const progress = calculateTargetProgress(
    '2026-12-29',
    [
      {
        ...sales[0],
        quantityLiters: 50,
        pricePerLiter: 80,
        totalAmount: 4000,
      },
    ],
    5500,
    50,
    [],
  );
  assert.equal(progress.actualRevenue, 4000);
  assert.equal(progress.remainingRevenue, 1500);
  assert.equal(progress.revenuePercent, 72.73);
  assert.equal(progress.actualLiters, 50);
  assert.equal(progress.remainingLiters, 0);
  assert.equal(progress.litersPercent, 100);
});

test('ledger orders newest entries first and never merges separate sales', () => {
  const ledger = buildCustomerLedger('cust_rahim', sales, payments);
  assert.equal(ledger.length, 3);
  assert.equal(ledger[0].kind, 'payment');
  assert.equal(ledger[1].kind, 'sale');
  assert.equal(ledger[2].kind, 'sale');
});

test('conflict-safe merge keeps newer cloud record and protects pending deletes', () => {
  const local = [
    { id: 'a', clientUpdatedAtMs: 100, val: 'old' },
    { id: 'b', clientUpdatedAtMs: 300, val: 'local-newer' },
    { id: 'c', clientUpdatedAtMs: 200, val: 'to-delete' },
  ];
  const cloud = [
    { id: 'a', clientUpdatedAtMs: 200, val: 'cloud-newer' },
    { id: 'b', clientUpdatedAtMs: 150, val: 'cloud-older' },
    { id: 'c', clientUpdatedAtMs: 200, val: 'cloud-copy' },
  ];
  const merged = mergeByNewest(local, cloud, new Set(['b']), new Set(['c']));
  assert.equal(merged.length, 2);
  assert.equal(merged.find((x) => x.id === 'a')?.val, 'cloud-newer');
  assert.equal(merged.find((x) => x.id === 'b')?.val, 'local-newer');
  assert.equal(merged.find((x) => x.id === 'c'), undefined);
});

import {
  buildBusinessSummaryData,
  buildUnifiedActivityList,
  calculatePercentChange,
  getBengaliFullDate,
} from './accounting';

test('calculatePercentChange returns null when previous baseline is zero or negative', () => {
  assert.equal(calculatePercentChange(5000, 0), null);
  assert.equal(calculatePercentChange(5000, -100), null);
  assert.equal(calculatePercentChange(120, 100), 20);
  assert.equal(calculatePercentChange(75, 100), -25);
});

test('getBengaliFullDate formats readable Bengali month label', () => {
  assert.equal(getBengaliFullDate('2026-12-29'), '29 ডিসেম্বর 2026');
});

test('buildBusinessSummaryData computes exact totals and honest null delta when no prior period data', () => {
  const summary = buildBusinessSummaryData('month', sales, payments, expenses, '2026-12-29');
  assert.equal(summary.totalSales, 560);
  assert.equal(summary.totalExpenses, 720);
  assert.equal(summary.estimatedProfit, -160);
  assert.equal(summary.salesDeltaPercent, null);
  assert.equal(summary.expensesDeltaPercent, null);
  assert.ok(summary.chartPoints.length > 0);
});

test('buildUnifiedActivityList combines sales, payments, and expenses newest first', () => {
  const list = buildUnifiedActivityList(sales, payments, expenses);
  assert.equal(list.length, 4);
  assert.equal(list[0].kind, 'payment');
  assert.equal(list[1].kind, 'sale');
  assert.equal(list[2].kind, 'expense');
  assert.equal(list[3].kind, 'sale');
});
