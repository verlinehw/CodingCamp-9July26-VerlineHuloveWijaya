# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement `css/style.css` and `js/app.js` for the already-scaffolded `index.html` shell.
The app is pure Vanilla JavaScript — no framework, no build step. Chart.js 4.4.0 is loaded
from CDN. Data persists in `localStorage` under the key `"expense_transactions"`.

Implementation follows the component breakdown in the design document:
State Manager → Form Controller → Transaction List Renderer → Balance Display →
Chart Controller → App Initialisation → wiring everything together.

---

## Tasks

- [x] 1. Create the stylesheet (`css/style.css`)
  - [x] 1.1 Scaffold `css/style.css` with base reset and CSS custom properties
    - Create `css/style.css` with a CSS reset (`box-sizing`, `margin`, `padding`).
    - Define CSS custom properties for colours, spacing, border-radius, and shadows.
    - Style `.app-wrapper`, `.app-header`, `.app-title`, `.balance-card`, and `.balance-amount`.
    - Style `.app-main` as a two-column CSS Grid (left/right columns).
    - _Requirements: 4.1 — balance display must always be visible_

  - [x] 1.2 Style form, transaction list, and chart card
    - Style `.card`, `.card-title`, `.form-group`, `label`, `input`, `select`, `.btn-add`.
    - Style `.transaction-list` as a scrollable `<ul>` (max-height + overflow-y: auto).
    - Style individual `.transaction-item` rows (flex layout: name, amount, category, date, delete button).
    - Style `.btn-delete` (small, icon-style).
    - Style `.empty-state` (centred, muted text, hidden by default via `display: none`).
    - Style `.chart-container` (fixed height so Chart.js renders correctly).
    - Style `.error-msg` in red beneath each field.
    - Add basic responsive breakpoint (single-column below 700 px).
    - _Requirements: 2.1, 2.3, 2.4, 5.5, 5.6_

- [x] 2. Implement the State Manager in `js/app.js`
  - [x] 2.1 Scaffold `js/app.js` and implement `loadTransactions` / `saveTransactions`
    - Create `js/app.js` with a module-level `let transactions = []` array.
    - Implement `loadTransactions()`: reads `"expense_transactions"` from `localStorage`,
      parses JSON, validates that the result is an array, and returns `[]` on any failure.
    - Implement `saveTransactions(transactions)`: serialises the array to JSON and calls
      `localStorage.setItem`; wraps in `try/catch` and logs a console warning on quota error
      without mutating the in-memory array.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6_

  - [ ]* 2.2 Write property test for persistence round-trip (Property 8)
    - **Property 8: Persistence round-trip**
    - For any valid `Transaction[]` `t`, `saveTransactions(t)` then `loadTransactions()` SHALL
      return an array structurally equal to `t` (same IDs, names, amounts, categories, dates,
      same order).
    - Test with empty array, single item, and multiple items of mixed categories.
    - Verify `loadTransactions()` returns `[]` when localStorage contains invalid JSON.
    - **Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5**

  - [x] 2.3 Implement `addTransaction` and `deleteTransaction`
    - Implement `addTransaction(transaction)`: pushes to `transactions[]`, then calls
      `saveTransactions`.
    - Implement `deleteTransaction(id)`: filters out the item with the matching ID and calls
      `saveTransactions`; if `id` is absent, empty, or unmatched the array is left unchanged
      (no save, no UI refresh triggered from this function).
    - _Requirements: 3.1, 3.5, 6.1, 6.2_

  - [ ]* 2.4 Write property test for delete correctness (Property 4)
    - **Property 4: Delete correctness**
    - For any `transactions` array and any transaction `t` in it, after `deleteTransaction(t.id)`
      the array SHALL NOT contain `t`.
    - For any ID not present in the array, `deleteTransaction` SHALL leave the array unchanged.
    - **Validates: Requirements 3.1, 3.5**

- [x] 3. Implement the Form Controller
  - [x] 3.1 Implement `validateForm`
    - Write `validateForm(name, amount, category)` returning `{ valid, errors }`.
    - `name`: set `errors.itemName` if empty string after trim.
    - `amount`: parse with `parseFloat`; set `errors.amount` if empty, `NaN`, `Infinity`,
      `≤ 0`, or `> 999_999_999.99`.
    - `category`: set `errors.category` if not one of `["Food","Transport","Fun"]`.
    - Function has no side effects (pure).
    - _Requirements: 1.2, 1.3, 1.4, 8.2_

  - [ ]* 3.2 Write property test for validation (Property 1)
    - **Property 1: Validation rejects all invalid inputs**
    - For any combination of invalid inputs (empty name, zero/negative/non-numeric amount,
      unlisted category) `validateForm` SHALL return `{ valid: false }` with non-null error
      for the failing field.
    - For any valid combination, SHALL return `{ valid: true }` with all errors `null`.
    - **Validates: Requirements 1.2, 1.3, 1.4, 8.2**

  - [x] 3.3 Implement `createTransaction`, `showErrors`, `resetForm`, and `handleFormSubmit`
    - Implement `createTransaction(name, amount, category)`: calls `crypto.randomUUID()`,
      checks the generated ID is not already in `transactions` (regenerates on collision),
      rounds amount to 2 d.p. via `parseFloat(parseFloat(amount).toFixed(2))`, sets `date`
      to `new Date().toISOString()`.
    - Implement `showErrors(errors)`: sets `textContent` on `#itemNameError`, `#amountError`,
      `#categoryError` — uses `textContent` only (never `innerHTML`).
    - Implement `clearErrors()`: clears all three error spans.
    - Implement `resetForm()`: resets `#expenseForm` fields and clears error spans.
    - Implement `handleFormSubmit(event)`: prevents default, reads and trims inputs, calls
      `validateForm`; on failure calls `showErrors`; on success calls `createTransaction`,
      `addTransaction`, `renderTransactionList`, `updateBalance`, `updateChart`, `resetForm`.
    - _Requirements: 1.5, 1.6, 1.7, 1.8, 8.1, 8.3_

  - [ ]* 3.4 Write property test for transaction creation correctness (Property 2)
    - **Property 2: Transaction creation correctness**
    - For any valid `(name, amount, category)` triple, `createTransaction` SHALL return a
      Transaction where `name` equals the trimmed input, `amount` equals
      `parseFloat(parseFloat(amount).toFixed(2))`, `category` equals the input, `date` is a
      valid ISO 8601 string, and `id` is a non-empty string.
    - **Validates: Requirements 1.6**

- [ ] 4. Checkpoint — ensure State Manager and Form Controller tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Implement the Transaction List Renderer
  - [ ] 5.1 Implement `createTransactionItem` and `renderTransactionList`
    - Implement `createTransactionItem(transaction)`: creates an `<li class="transaction-item">`.
    - All user-supplied fields (`name`, `category`, amount, date) MUST be set via `textContent`,
      never via `innerHTML`.
    - Include a `<button class="btn-delete" data-id="{id}">` delete button.
    - Format amount with `formatCurrency`; format date from ISO string to a human-readable
      locale string (e.g. `new Date(t.date).toLocaleDateString()`).
    - Implement `renderTransactionList(transactions)`: clears `#transactionList` innerHTML,
      appends one `<li>` per transaction, attaches a delegated click listener for delete buttons,
      calls `toggleEmptyState(transactions.length === 0)`.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 8.1_

  - [x] 5.2 Implement `toggleEmptyState`
    - Implement `toggleEmptyState(isEmpty)`: sets `display: none` / `display: block` on
      `#emptyState`.
    - _Requirements: 2.3, 2.4_

  - [ ]* 5.3 Write property test for list render correctness (Property 3)
    - **Property 3: Transaction list renders correctly**
    - For any `transactions` array, `renderTransactionList` SHALL produce exactly
      `transactions.length` `<li>` elements in `#transactionList`.
    - When array is empty, `#emptyState` SHALL be visible; when non-empty it SHALL be hidden.
    - Calling the function twice with the same array SHALL produce the same count (no duplicates).
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4**

- [ ] 6. Implement the Balance Display
  - [x] 6.1 Implement `formatCurrency` and `updateBalance`
    - Implement `formatCurrency(amount)`: returns `'$' + amount.toFixed(2)`.
    - Implement `updateBalance(transactions)`: sums all `t.amount` values with `reduce`,
      calls `formatCurrency`, assigns result to `#totalBalance` via `textContent`.
    - When array is empty the displayed value SHALL be `"$0.00"`.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_

  - [ ]* 6.2 Write property test for currency format invariant (Property 6)
    - **Property 6: Currency format invariant**
    - For any finite non-negative number `a`, `formatCurrency(a)` SHALL return a string
      starting with `"$"` and ending with exactly `"."` followed by exactly two digits.
    - Test boundary values: `0`, `0.1`, `0.005`, `999999999.99`.
    - **Validates: Requirements 4.1**

  - [ ]* 6.3 Write property test for balance equals sum of amounts (Property 5)
    - **Property 5: Balance equals sum of amounts**
    - For any `transactions` array, the text in `#totalBalance` after `updateBalance` SHALL
      equal `formatCurrency(transactions.reduce((s, t) => s + t.amount, 0))`.
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**

- [ ] 7. Implement the Chart Controller
  - [x] 7.1 Implement `getCategoryTotals`
    - Implement `getCategoryTotals(transactions)`: initialise `{ Food: 0, Transport: 0, Fun: 0 }`,
      iterate transactions and accumulate amounts.
    - Categories not matching the three keys are ignored (loop invariant: totals ≥ 0 after each step).
    - Returns `CategoryTotals` with all three keys always present.
    - _Requirements: 5.1, 5.4_

  - [ ]* 7.2 Write property test for chart–state consistency (Property 7)
    - **Property 7: Chart–state consistency**
    - For any `transactions` array, `getCategoryTotals` SHALL return an object with exactly
      the keys `"Food"`, `"Transport"`, `"Fun"`, each ≥ 0, and their sum SHALL equal the sum
      of all `transaction.amount` values.
    - After `updateChart(transactions)`, `chartInstance.data.datasets[0].data` SHALL equal
      `[totals.Food, totals.Transport, totals.Fun]`.
    - When array is non-empty `#chartEmptyState` SHALL be hidden; when empty it SHALL be visible.
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6**

  - [x] 7.3 Implement `toggleChartEmptyState`, `initChart`, and `updateChart`
    - Implement `toggleChartEmptyState(isEmpty)`: sets `display: none` / `display: block` on
      `#chartEmptyState`; hides/shows `#expenseChart` canvas accordingly.
    - Implement `initChart()`: creates the Chart.js pie instance on `#expenseChart` with
      labels `["Food","Transport","Fun"]`, initial data `[0,0,0]`, background colours
      `["#FF6384","#36A2EB","#FFCE56"]`; assigns to module-level `chartInstance`.
    - Implement `updateChart(transactions)`: calls `getCategoryTotals`, updates
      `chartInstance.data.datasets[0].data`, calls `chartInstance.update()`, calls
      `toggleChartEmptyState`.
    - _Requirements: 5.1, 5.2, 5.3, 5.5, 5.6, 7.3_

- [ ] 8. Implement App Initialisation and wiring
  - [x] 8.1 Implement `init` and wire `DOMContentLoaded`
    - Implement `init()`:
      1. `transactions = loadTransactions()`
      2. `renderTransactionList(transactions)`
      3. `updateBalance(transactions)`
      4. Wrap `initChart()` in `try/catch`; on error log a console warning and ensure
         `#chartEmptyState` is visible (graceful CDN-failure degradation).
      5. `updateChart(transactions)` (only if `chartInstance` is set)
      6. `document.getElementById('expenseForm').addEventListener('submit', handleFormSubmit)`
    - Register: `document.addEventListener('DOMContentLoaded', init)` at the bottom of `app.js`.
    - _Requirements: 7.1, 7.2, 7.3_

  - [x] 8.2 Wire delete event delegation on `#transactionList`
    - Inside `renderTransactionList` (or via a single top-level delegated listener), handle
      click events on `.btn-delete` buttons: read `dataset.id`, call `deleteTransaction(id)`,
      then re-render list, update balance, update chart.
    - If `dataset.id` is absent or matches nothing, do nothing (Requirement 3.5).
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [ ] 9. Checkpoint — ensure all unit and property tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 10. Security and XSS verification
  - [ ] 10.1 Audit all DOM writes in `js/app.js` for XSS safety
    - Search `app.js` for any usage of `.innerHTML`, `insertAdjacentHTML`, `document.write`,
      or `outerHTML` that receives user-supplied data.
    - Confirm every item name, category, amount, and date string is set exclusively via
      `textContent`.
    - Confirm `showErrors` and `createTransactionItem` use `textContent` only.
    - _Requirements: 8.1_

  - [ ]* 10.2 Write XSS boundary test
    - Create a transaction with `name = '<img src=x onerror=alert(1)>'`.
    - After `renderTransactionList`, assert that the rendered `<li>` contains no `<img>` tag
      and that the raw string appears as literal text in `textContent`.
    - **Validates: Requirements 8.1**

- [ ] 11. Write unit tests for pure functions
  - [ ]* 11.1 Unit tests for `validateForm`
    - `validateForm('', '12', 'Food')` → `valid: false`, `errors.itemName` non-null.
    - `validateForm('  ', '12', 'Food')` → `valid: false` (whitespace-only name).
    - `validateForm('Lunch', '0', 'Food')` → `valid: false`, `errors.amount` non-null.
    - `validateForm('Lunch', '-5', 'Food')` → `valid: false`, `errors.amount` non-null.
    - `validateForm('Lunch', 'abc', 'Food')` → `valid: false`, `errors.amount` non-null.
    - `validateForm('Lunch', '1000000000', 'Food')` → `valid: false` (exceeds max).
    - `validateForm('Lunch', '12.50', '')` → `valid: false`, `errors.category` non-null.
    - `validateForm('Lunch', '12.50', 'Food')` → `valid: true`, all errors `null`.
    - _Requirements: 1.2, 1.3, 1.4_

  - [ ]* 11.2 Unit tests for `getCategoryTotals`
    - `getCategoryTotals([])` → `{ Food: 0, Transport: 0, Fun: 0 }`.
    - Single Food item with amount 10 → `{ Food: 10, Transport: 0, Fun: 0 }`.
    - Two Food items (10 + 5) and one Transport (15) → `{ Food: 15, Transport: 15, Fun: 0 }`.
    - Sum of all values equals sum of all `transaction.amount` values.
    - _Requirements: 5.1, 5.4_

  - [ ]* 11.3 Unit tests for `formatCurrency`
    - `formatCurrency(7.5)` → `"$7.50"`.
    - `formatCurrency(0)` → `"$0.00"`.
    - `formatCurrency(1200)` → `"$1200.00"`.
    - `formatCurrency(0.005)` → matches `^\$\d+\.\d{2}$`.
    - _Requirements: 4.1_

  - [ ]* 11.4 Unit tests for `loadTransactions` / `saveTransactions` round-trip
    - Save a mixed-category array, reload it, assert deep equality.
    - Corrupt `localStorage` with `"not-json"`, assert `loadTransactions()` returns `[]`.
    - Save `[]`, assert `loadTransactions()` returns `[]`.
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

- [ ] 12. Write integration test scenarios (manual browser tests)
  - [ ]* 12.1 Add → Persist scenario
    - Open app in browser, add an expense (e.g. "Lunch", $12.50, Food).
    - Verify the item appears in the transaction list and balance shows `$12.50`.
    - Reload the page; verify the item is still present (LocalStorage persistence).
    - _Requirements: 6.1, 6.3, 7.1_

  - [ ]* 12.2 Delete → Update scenario
    - Add one expense, then delete it via the delete button.
    - Verify: transaction list is empty, empty-state message is visible, balance shows `$0.00`,
      chart empty-state is visible.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 4.4, 5.5_

  - [ ]* 12.3 Multiple categories → chart proportions scenario
    - Add one Food ($30), one Transport ($15), one Fun ($5).
    - Verify pie chart renders three segments; hover tooltips show correct formatted amounts.
    - _Requirements: 5.1, 5.2_

  - [ ]* 12.4 Empty-state toggle scenario
    - Start with empty app: verify `#emptyState` and `#chartEmptyState` are visible.
    - Add one expense: verify both empty states are hidden.
    - Delete that expense: verify both empty states are visible again.
    - _Requirements: 2.3, 2.4, 5.5, 5.6_

  - [ ]* 12.5 Validation error display scenario
    - Submit the form with all fields blank; verify three inline error messages appear.
    - Fill only the name and re-submit; verify only amount and category errors appear.
    - Fix all fields and submit; verify errors clear and a new transaction appears.
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.7_

  - [ ]* 12.6 CDN failure graceful degradation scenario
    - Temporarily remove the Chart.js `<script>` tag; reload the page.
    - Verify the app console-warns instead of crashing, the transaction form works, the
      balance updates correctly, and `#chartEmptyState` is visible.
    - _Requirements: 7.3_

- [ ] 13. Final Checkpoint — full feature review
  - Ensure all automated tests pass and no console errors appear in the browser.
  - Ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP delivery.
- All property tests (Properties 1–9) can be implemented with `fast-check` via CDN in a
  separate `tests/` directory, or as manual assertion scripts run in the browser console.
- Every task references specific requirements for traceability.
- Checkpoints (tasks 4, 9, 13) ensure incremental validation at meaningful boundaries.
- `js/app.js` is a single flat module — no `import`/`export` needed; all functions share
  the same module scope.
- `textContent` discipline (task 10) is a hard security requirement per Requirement 8.1.

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3"] },
    { "id": 3, "tasks": ["2.4", "3.1"] },
    { "id": 4, "tasks": ["3.2", "3.3"] },
    { "id": 5, "tasks": ["3.4", "5.1", "6.1", "7.1"] },
    { "id": 6, "tasks": ["5.2", "5.3", "6.2", "6.3", "7.2"] },
    { "id": 7, "tasks": ["7.3"] },
    { "id": 8, "tasks": ["8.1", "8.2"] },
    { "id": 9, "tasks": ["10.1", "11.1", "11.2", "11.3", "11.4"] },
    { "id": 10, "tasks": ["10.2", "12.1", "12.2", "12.3", "12.4", "12.5", "12.6"] }
  ]
}
```
