# Security Specification — Milk Business হিসাব

## 1. Data Invariants
1. Every document under `/users/{userId}/...` belongs strictly to `userId` (`request.auth.uid == userId` and `request.auth.token.email_verified == true`).
2. Cross-account access is mathematically impossible: User A can never `get`, `list`, `create`, `update`, or `delete` any document under User B's path.
3. All document IDs match `^[a-zA-Z0-9_\-]+$` with length `1..128`.
4. All numeric amounts (`quantityLiters`, `pricePerLiter`, `totalAmount`, `amount`, `unitPrice`, `revenueTarget`, `litersTarget`) are strictly bounded finite positive/non-negative numbers (`> 0` or `>= 0`).
5. `MilkSale.totalAmount` cannot diverge maliciously from `quantityLiters * pricePerLiter` (checked within ৳0.50 rounding tolerance).
6. `CustomerPayment` and `MilkSale` cannot reference a non-existent `customerId` (Wait: for offline batch sync where a customer and sale are queued together, we verify ownership via `userId == request.auth.uid` on parent path and strict `isValidId(customerId)` + non-empty `customerName`).
7. Immutable fields (`id`, `userId`, `recordedAt`, `createdAt`) cannot be modified after creation.
8. Server timestamps (`request.time`) are strictly enforced on `createdAt` (create) and `updatedAt` (create/update).
9. `customExpenseCategories` array is strictly capped at `<= 30` elements and first element (if non-empty) validated as string.
10. Unknown "shadow" fields are rejected on every create (`keys().hasOnly(...)`) and update (`affectedKeys().hasOnly(...)`).

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Cross-tenant read**: User A calls `get('/users/userB/customers/c1')`.
2. **Cross-tenant list**: User A calls `list('/users/userB/milkSales')`.
3. **Spoofed userId on create**: User A writes `/users/userA/customers/c1` with `userId: "userB"`.
4. **Shadow field injection on create**: User A writes `/users/userA/customers/c1` with extra `isAdmin: true`.
5. **Shadow field injection on update**: User A updates `/users/userA/milkSales/s1` with extra `verified: true`.
6. **Immutable ownerId tampering**: User A updates `/users/userA/expenses/e1` changing `userId` to `"userB"`.
7. **Immutable createdAt tampering**: User A updates `/users/userA/expenses/e1` altering `createdAt`.
8. **Negative milk sale quantity**: User A creates `/users/userA/milkSales/s1` with `quantityLiters: -5`.
9. **Tampered sale total**: User A creates `/users/userA/milkSales/s1` with `quantityLiters: 5, pricePerLiter: 80, totalAmount: 99999`.
10. **ID poisoning**: User A creates `/users/userA/customers/` with a 200-char ID containing spaces/symbols.
11. **Unverified email write**: Token with `email_verified: false` attempts to create `/users/userA/customers/c1`.
12. **Array DoS attack**: User A updates `/users/userA/config/settings` with `customExpenseCategories` containing 100 strings.
