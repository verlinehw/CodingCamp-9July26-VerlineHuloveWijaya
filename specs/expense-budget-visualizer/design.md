# Design Document: Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a client-side web application built with plain HTML, CSS, and Vanilla JavaScript. It allows users to log personal expenses by name, amount, and category, then visualizes their spending distribution via a live-updating Chart.js pie chart. All data is persisted in the browser's Local Storage — no backend, no frameworks, no build step required.

The app runs as a standalone single-page application. The `index.html` skeleton is already in place; the work consists of implementing `css/style.css` and `js/app.js` to bring the interface to life.

## Architecture

```mermaid
graph TD
    User([User])

    subgraph Browser
        HTML[index.html<br/>Static Shell]
        CSS[css/style.css<br/>Presentation Layer]
        JS[js/app.js<br/>Application Logic]
        LS[(LocalStorage<br/>Data Persistence)]
        ChartJS[Chart.js 4.4.0<br/>CDN Library]
    end

    User -->|interacts with| HTML
    HTML --> CSS
    HTML --> JS
    JS -->|reads / writes| LS
    JS -->|creates & updates| ChartJS
    ChartJS -->|renders into| HTML
```

The architecture is a single-layer client application — there is no server, API, or build pipeline. `js/app.js` is the sole logic module and owns every responsibility: state management, DOM manipulation, persistence, validation, and chart control.

## Sequence Diagrams

### Add Expense Flow

```mermaid
sequenceDiagram
    actor User
    participant Form as #expenseForm
    participant JS as app.js
    participant LS as LocalStorage
    participant DOM as Transaction List + Balance
    participant Chart as Chart.js

    User->>Form: Fills itemName, amount, category & clicks "Add Expense"
    Form->>JS: submit event fires
    JS->>JS: validateForm() → checks all fields non-empty, amount > 0
    alt Validation fails
        JS->>Form: showErrors() — display error messages inline
    else Validation passes
        JS->>JS: createTransaction(name, amount, category) → {id, name, amount, category, date}
        JS->>LS: saveTransactions(transactions[])
        JS->>DOM: renderTransactionList(transactions[])
        JS->>DOM: updateBalance(totalSpent)
        JS->>Chart: updateChart(categoryTotals)
        JS->>Form: resetForm()
    end
```

### Delete Expense Flow

```mermaid
sequenceDiagram
    actor User
    participant DOM as Transaction List
    participant JS as app.js
    participant LS as LocalStorage
    participant Chart as Chart.js

    User->>DOM: Clicks delete button on a transaction item
    DOM->>JS: click event (data-id attribute)
    JS->>JS: deleteTransaction(id) → filters transactions[]
    JS->>LS: saveTransactions(transactions[])
    JS->>DOM: renderTransactionList(transactions[])
    JS->>DOM: updateBalance(totalSpent)
    JS->>Chart: updateChart(categoryTotals)
```

### App Initialisation Flow

```mermaid
sequenceDiagram
    participant Browser
    participant JS as app.js
    participant LS as LocalStorage
    participant DOM as DOM
    participant Chart as Chart.js

    Browser->>JS: DOMContentLoaded
    JS->>LS: loadTransactions() → parse JSON or return []
    JS->>DOM: renderTransactionList(transactions[])
    JS->>DOM: updateBalance(totalSpent)
    JS->>Chart: initChart() — create Chart instance
    JS->>Chart: updateChart(categoryTotals)
```

## Components and Interfaces

### Component 1: State Manager

**Purpose**: Holds the single source of truth — the in-memory `transactions` array — and syncs it with LocalStorage.

**Interface**:
```javascript
// In-memory state
let transactions = []  // Transaction[]

// Load from LocalStorage on boot
function loadTransactions()  // returns Transaction[]

// Persist current state
function saveTransactions(transactions)  // returns void

// Add a new transaction object to the array
function addTransaction(transaction)  // returns void

// Remove transaction by ID
function deleteTransaction(id)  // returns void
```

**Responsibilities**:
- Parse and validate JSON from LocalStorage on load
- Serialize state to JSON on every mutation
- Provide the current array to all rendering functions

---

### Component 2: Form Controller

**Purpose**: Handles user input, inline validation, and transaction creation.

**Interface**:
```javascript
// Validate all three form fields
function validateForm(name, amount, category)  // returns { valid: boolean, errors: ErrorMap }

// Build a new transaction object from raw inputs
function createTransaction(name, amount, category)  // returns Transaction

// Show inline error messages in the DOM
function showErrors(errors)  // returns void

// Clear all form fields and error messages
function resetForm()  // returns void
```

**Responsibilities**:
- Listen for `submit` event on `#expenseForm`
- Prevent default browser submission
- Run validation and surface errors next to each field
- Delegate to State Manager on success

---

### Component 3: Transaction List Renderer

**Purpose**: Renders the scrollable transaction list and handles delete actions.

**Interface**:
```javascript
// Re-render the full list from the current transactions array
function renderTransactionList(transactions)  // returns void

// Create a single <li> element for one transaction
function createTransactionItem(transaction)  // returns HTMLElement

// Toggle empty-state message visibility
function toggleEmptyState(isEmpty)  // returns void
```

**Responsibilities**:
- Clear and rebuild `#transactionList` on every state change
- Attach delete button listeners via event delegation on the list
- Show/hide `#emptyState` based on list length

---

### Component 4: Balance Display

**Purpose**: Computes and displays the running total of all expenses.

**Interface**:
```javascript
// Sum all transaction amounts and update #totalBalance
function updateBalance(transactions)  // returns void

// Format a number as a dollar string
function formatCurrency(amount)  // returns string  e.g. "$12.50"
```

**Responsibilities**:
- Recalculate total on every add/delete
- Format with two decimal places and `$` prefix

---

### Component 5: Chart Controller

**Purpose**: Creates and keeps the Chart.js pie chart in sync with current data.

**Interface**:
```javascript
// Create Chart.js instance (called once on init)
function initChart()  // returns Chart

// Aggregate amounts by category and push new data to the chart
function updateChart(transactions)  // returns void

// Group transactions into { Food: n, Transport: n, Fun: n }
function getCategoryTotals(transactions)  // returns CategoryTotals

// Show/hide #chartEmptyState based on whether data exists
function toggleChartEmptyState(isEmpty)  // returns void
```

**Responsibilities**:
- Own the single `Chart` instance (stored in module-level variable)
- Call `chart.update()` after mutating `chart.data`
- Show empty state overlay when no transactions exist

## Data Models

### Transaction

```javascript
/**
 * @typedef {Object} Transaction
 * @property {string} id        - Unique ID: crypto.randomUUID() or Date.now().toString()
 * @property {string} name      - Item name, e.g. "Lunch"
 * @property {number} amount    - Positive number, e.g. 12.50
 * @property {string} category  - One of: "Food" | "Transport" | "Fun"
 * @property {string} date      - ISO 8601 date string, e.g. "2025-07-09T10:30:00.000Z"
 */
```

**Validation Rules**:
- `name`: non-empty string after trimming whitespace
- `amount`: numeric, greater than `0`, parsed with `parseFloat`
- `category`: must be one of the three allowed values

---

### CategoryTotals

```javascript
/**
 * @typedef {Object} CategoryTotals
 * @property {number} Food
 * @property {number} Transport
 * @property {number} Fun
 */
```

---

### ErrorMap

```javascript
/**
 * @typedef {Object} ErrorMap
 * @property {string|null} itemName   - Error message or null
 * @property {string|null} amount     - Error message or null
 * @property {string|null} category   - Error message or null
 */
```

---

### LocalStorage Schema

Key: `"expense_transactions"`
Value: JSON-serialised `Transaction[]`

```javascript
// Write
localStorage.setItem("expense_transactions", JSON.stringify(transactions))

// Read
const raw = localStorage.getItem("expense_transactions")
const transactions = raw ? JSON.parse(raw) : []
```

## Algorithmic Pseudocode

### Main Initialisation Algorithm

```javascript
// ALGORITHM: init
// Called once when DOMContentLoaded fires
// Preconditions:  DOM is fully parsed; Chart.js is loaded from CDN
// Postconditions: App is interactive; chart and list reflect persisted data

function init() {
  transactions = loadTransactions()   // [] if nothing stored
  renderTransactionList(transactions)
  updateBalance(transactions)
  initChart()                         // creates Chart instance
  updateChart(transactions)
  document.getElementById('expenseForm')
    .addEventListener('submit', handleFormSubmit)
}
```

**Preconditions**: `DOMContentLoaded` has fired; `Chart` global exists.
**Postconditions**: All UI reflects the persisted state; form listener is registered.

---

### Form Submit Algorithm

```javascript
// ALGORITHM: handleFormSubmit
// Preconditions:  submit event fired; DOM inputs exist
// Postconditions: new transaction added OR inline errors shown

function handleFormSubmit(event) {
  event.preventDefault()

  const name     = document.getElementById('itemName').value.trim()
  const amount   = document.getElementById('amount').value.trim()
  const category = document.getElementById('category').value

  const { valid, errors } = validateForm(name, amount, category)

  if (!valid) {
    showErrors(errors)   // surface error text next to each field
    return
  }

  clearErrors()

  const transaction = createTransaction(name, amount, category)
  addTransaction(transaction)          // mutates transactions[], persists
  renderTransactionList(transactions)
  updateBalance(transactions)
  updateChart(transactions)
  resetForm()
}
```

**Preconditions**: `transactions` array is initialised.
**Postconditions**: `transactions` has one more item; UI and chart are updated; form is cleared.

---

### Validation Algorithm

```javascript
// ALGORITHM: validateForm
// Preconditions:  name, amount, category are strings
// Postconditions: returns {valid, errors}; no side effects

function validateForm(name, amount, category) {
  const errors = { itemName: null, amount: null, category: null }
  let valid = true

  if (name === '') {
    errors.itemName = 'Item name is required.'
    valid = false
  }

  const parsed = parseFloat(amount)
  if (amount === '' || isNaN(parsed) || parsed <= 0) {
    errors.amount = 'Enter a valid amount greater than 0.'
    valid = false
  }

  const allowed = ['Food', 'Transport', 'Fun']
  if (!allowed.includes(category)) {
    errors.category = 'Please select a category.'
    valid = false
  }

  return { valid, errors }
}
```

**Preconditions**: `name`, `amount`, `category` are strings (possibly empty).
**Postconditions**: Returns an `ErrorMap` and boolean; no DOM mutations.
**Loop Invariants**: N/A (no loops).

---

### Delete Transaction Algorithm

```javascript
// ALGORITHM: handleDeleteClick (event-delegated to #transactionList)
// Preconditions:  clicked element has data-id attribute; transactions[] initialised
// Postconditions: transaction removed from array; UI and chart updated

function handleDeleteClick(event) {
  const btn = event.target.closest('.btn-delete')
  if (!btn) return                          // not a delete button — ignore

  const id = btn.dataset.id
  transactions = transactions.filter(t => t.id !== id)
  saveTransactions(transactions)
  renderTransactionList(transactions)
  updateBalance(transactions)
  updateChart(transactions)
}
```

**Preconditions**: `btn.dataset.id` matches a valid transaction ID.
**Postconditions**: `transactions` has one fewer item; `#transactionList` and chart reflect new state.

---

### Category Aggregation Algorithm

```javascript
// ALGORITHM: getCategoryTotals
// Preconditions:  transactions is Transaction[]
// Postconditions: returns CategoryTotals; no side effects
// Loop Invariant: totals object only contains non-negative sums of processed items

function getCategoryTotals(transactions) {
  const totals = { Food: 0, Transport: 0, Fun: 0 }

  for (const t of transactions) {
    // Loop invariant: all categories in totals are >= 0
    if (totals[t.category] !== undefined) {
      totals[t.category] += t.amount
    }
  }

  return totals
}
```

**Preconditions**: Every `transaction.category` is one of `"Food"`, `"Transport"`, `"Fun"`.
**Postconditions**: Returns `{ Food: n, Transport: n, Fun: n }` where all values are `≥ 0`.
**Loop Invariant**: After processing `k` transactions, `totals[c]` equals the sum of amounts for all processed transactions in category `c`.

---

### Chart Update Algorithm

```javascript
// ALGORITHM: updateChart
// Preconditions:  chartInstance is a valid Chart.js object; transactions is Transaction[]
// Postconditions: chart.data reflects current category totals; chart re-rendered

function updateChart(transactions) {
  const totals = getCategoryTotals(transactions)
  const hasData = transactions.length > 0

  toggleChartEmptyState(!hasData)

  chartInstance.data.datasets[0].data = [
    totals.Food,
    totals.Transport,
    totals.Fun
  ]

  chartInstance.update()
}
```

**Preconditions**: `chartInstance` created by `initChart()`; not null.
**Postconditions**: Pie chart visually matches current `transactions` state.

## Key Functions with Formal Specifications

### `loadTransactions() → Transaction[]`

```javascript
function loadTransactions() {
  try {
    const raw = localStorage.getItem('expense_transactions')
    return raw ? JSON.parse(raw) : []
  } catch {
    return []   // corrupt data — start fresh
  }
}
```

**Preconditions**: None (safe to call at any time).
**Postconditions**: Returns a valid `Transaction[]`; never throws; returns `[]` on parse error.

---

### `saveTransactions(transactions) → void`

```javascript
function saveTransactions(transactions) {
  localStorage.setItem('expense_transactions', JSON.stringify(transactions))
}
```

**Preconditions**: `transactions` is a serialisable `Transaction[]`.
**Postconditions**: LocalStorage key `"expense_transactions"` contains the serialised array.

---

### `createTransaction(name, amount, category) → Transaction`

```javascript
function createTransaction(name, amount, category) {
  return {
    id:       crypto.randomUUID(),
    name:     name,
    amount:   parseFloat(parseFloat(amount).toFixed(2)),
    category: category,
    date:     new Date().toISOString()
  }
}
```

**Preconditions**: `name` non-empty; `amount` parseable positive number; `category` is valid.
**Postconditions**: Returns a `Transaction` with a unique ID and amount rounded to 2 decimal places.

---

### `updateBalance(transactions) → void`

```javascript
function updateBalance(transactions) {
  const total = transactions.reduce((sum, t) => sum + t.amount, 0)
  document.getElementById('totalBalance').textContent = formatCurrency(total)
}
```

**Preconditions**: `#totalBalance` element exists in the DOM.
**Postconditions**: `#totalBalance` displays the sum of all `transaction.amount` values formatted as currency.

---

### `formatCurrency(amount) → string`

```javascript
function formatCurrency(amount) {
  return '$' + amount.toFixed(2)
}
```

**Preconditions**: `amount` is a finite number.
**Postconditions**: Returns a string matching `^\$\d+\.\d{2}$`.

---

### `initChart() → void`

```javascript
function initChart() {
  const ctx = document.getElementById('expenseChart').getContext('2d')
  chartInstance = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Food', 'Transport', 'Fun'],
      datasets: [{
        data: [0, 0, 0],
        backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56'],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${formatCurrency(ctx.parsed)}`
          }
        }
      }
    }
  })
}
```

**Preconditions**: `Chart` global loaded from CDN; `#expenseChart` canvas exists.
**Postconditions**: Module-level `chartInstance` is set; chart renders an empty pie.

## Example Usage

```javascript
// 1. Boot — called automatically on page load
document.addEventListener('DOMContentLoaded', init)

// 2. Valid form submission produces a transaction
const tx = createTransaction('Lunch', '12.50', 'Food')
// → { id: "abc-...", name: "Lunch", amount: 12.50, category: "Food", date: "..." }

// 3. Validation rejects empty name
const { valid, errors } = validateForm('', '12.50', 'Food')
// → { valid: false, errors: { itemName: 'Item name is required.', amount: null, category: null } }

// 4. Category totals for the chart
const totals = getCategoryTotals([
  { category: 'Food',      amount: 30 },
  { category: 'Transport', amount: 15 },
  { category: 'Food',      amount: 10 }
])
// → { Food: 40, Transport: 15, Fun: 0 }

// 5. Currency formatting
formatCurrency(7.5)   // → "$7.50"
formatCurrency(0)     // → "$0.00"
formatCurrency(1200)  // → "$1200.00"
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Validation rejects all invalid inputs

*For any* combination of form inputs where the item name is empty or whitespace-only, the amount is empty / non-numeric / zero / negative, or the category is not one of `"Food"`, `"Transport"`, `"Fun"`, `validateForm` SHALL return `{ valid: false }` with a non-null error message in the corresponding `ErrorMap` field. Conversely, for any combination where the name is non-empty after trimming, the amount is a positive number, and the category is valid, `validateForm` SHALL return `{ valid: true }` with all error fields set to `null`.

**Validates: Requirements 1.2, 1.3, 1.4, 8.2**

### Property 2: Transaction creation correctness

*For any* valid triple `(name, amount, category)`, `createTransaction(name, amount, category)` SHALL return a Transaction where `name` equals the trimmed input, `amount` equals `parseFloat(parseFloat(amount).toFixed(2))`, `category` equals the input category, `date` is a valid ISO 8601 string, and `id` is a non-empty string.

**Validates: Requirements 1.6**

### Property 3: Transaction list renders correctly

*For any* `transactions` array, calling `renderTransactionList(transactions)` SHALL produce a DOM state where the number of rendered list items equals the length of the array. When the array is empty the empty-state message SHALL be visible; when the array contains at least one item the empty-state message SHALL be hidden. Calling the function multiple times with the same array SHALL produce identical DOM output with no duplicates or stale items.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

### Property 4: Delete correctness

*For any* `transactions` array and any Transaction `t` in that array, after `deleteTransaction(t.id)` the resulting array SHALL not contain `t`. *For any* ID that does not match any Transaction in the array, `deleteTransaction` SHALL leave the array unchanged.

**Validates: Requirements 3.1, 3.5**

### Property 5: Balance equals sum of amounts

*For any* `transactions` array, `updateBalance(transactions)` SHALL display a string equal to `formatCurrency(transactions.reduce((s, t) => s + t.amount, 0))`. Because `validateForm` rejects amounts ≤ 0, this value is always ≥ `$0.00`. When the array is empty the displayed value SHALL be `"$0.00"`.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**

### Property 6: Currency format invariant

*For any* finite non-negative number `a`, `formatCurrency(a)` SHALL return a string that starts with `"$"` and ends with exactly one `"."` followed by exactly two digits.

**Validates: Requirements 4.1**

### Property 7: Chart–state consistency

*For any* `transactions` array, `getCategoryTotals(transactions)` SHALL return an object containing exactly the keys `"Food"`, `"Transport"`, and `"Fun"`, each mapped to a value ≥ 0, and their sum SHALL equal the sum of all `transaction.amount` values. After `updateChart(transactions)`, the chart dataset values SHALL equal `[totals.Food, totals.Transport, totals.Fun]`. When the array is non-empty the chart empty-state SHALL be hidden; when empty it SHALL be visible.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6**

### Property 8: Persistence round-trip

*For any* valid `Transaction[]` `t`, calling `saveTransactions(t)` followed by `loadTransactions()` SHALL return an array that is structurally equal to `t` — same IDs, names, amounts, categories, and dates in the same order. If LocalStorage contains absent or malformed JSON, `loadTransactions()` SHALL return `[]` without throwing.

**Validates: Requirements 6.1, 6.2, 6.3, 6.4, 6.5**

### Property 9: Unique transaction IDs

*For any* sequence of `n` calls to `createTransaction`, all `n` returned `id` values SHALL be pairwise distinct, ensuring that `deleteTransaction(id)` always targets exactly one item or performs no operation if the ID is not present.

**Validates: Requirements 3.1, 3.5, 8.3**

## Error Handling

### Scenario 1: LocalStorage parse failure

**Condition**: JSON in LocalStorage is malformed (e.g. corrupted by external write).
**Response**: `loadTransactions` wraps `JSON.parse` in a `try/catch` and returns `[]`.
**Recovery**: App starts with an empty list; user data is effectively reset rather than crashing.

---

### Scenario 2: Form submitted with empty / invalid fields

**Condition**: User submits `#expenseForm` with one or more invalid inputs.
**Response**: `validateForm` returns `valid: false` with per-field error messages; `showErrors` inserts text into the `.error-msg` spans already present in the HTML.
**Recovery**: Form is not reset; user can correct and resubmit.

---

### Scenario 3: Chart.js not loaded (CDN failure)

**Condition**: `Chart` global is `undefined` at `DOMContentLoaded`.
**Response**: `initChart` will throw; wrap in `try/catch` to log a console warning.
**Recovery**: App degrades gracefully — add/delete/balance still work; chart area shows empty state.

---

### Scenario 4: Amount edge cases (very large numbers, NaN)

**Condition**: User types a non-numeric string or an astronomically large number.
**Response**: `validateForm` catches `isNaN(parseFloat(amount))` and flags the field.
**Recovery**: Error shown inline; transaction not created.

## Testing Strategy

### Unit Testing Approach

Test pure functions in isolation using a minimal test harness or browser console assertions:

- `validateForm('', '12', 'Food')` → `valid: false`, `errors.itemName` set
- `validateForm('Lunch', '0', 'Food')` → `valid: false`, `errors.amount` set
- `validateForm('Lunch', '-5', 'Food')` → `valid: false`, `errors.amount` set
- `validateForm('Lunch', '12.50', 'Food')` → `valid: true`, all errors null
- `getCategoryTotals([])` → `{ Food: 0, Transport: 0, Fun: 0 }`
- `getCategoryTotals([{category:'Food',amount:10},{category:'Food',amount:5}])` → `{ Food: 15, ... }`
- `formatCurrency(7.5)` → `"$7.50"`
- `formatCurrency(0)` → `"$0.00"`

### Property-Based Testing Approach

**Property Test Library**: fast-check (if added) or manual boundary checks

Key properties to verify:
- For any valid `Transaction[]`, `getCategoryTotals` returns values summing to the total of all amounts.
- For any amount `a > 0`, `formatCurrency(a)` starts with `"$"` and contains exactly one `"."` followed by two digits.
- For any `Transaction[]`, `renderTransactionList` followed by `updateBalance` produces a balance equal to `transactions.reduce((s, t) => s + t.amount, 0)`.

### Integration Testing Approach

Manual end-to-end scenarios in the browser:

1. **Add → Persist**: Add an expense, reload the page, verify the item still appears.
2. **Delete → Update**: Delete the only expense; verify balance shows `$0.00` and chart empty state appears.
3. **Multiple categories**: Add one Food, one Transport, one Fun; verify pie chart shows three segments with correct proportions.
4. **Empty state toggle**: Start empty (empty state visible) → add item (empty state hidden) → delete item (empty state visible again).

## Performance Considerations

- `renderTransactionList` rebuilds the full list on every mutation. For typical personal use (< 500 transactions), this is imperceptible. If the list grows beyond that, introduce a virtual scroll or pagination.
- `chart.update()` triggers Chart.js's internal diff and re-render — already optimised by the library.
- LocalStorage reads/writes are synchronous but very fast for small JSON payloads (< 50 KB). No async handling needed.
- All DOM queries (`getElementById`) are called inside event handlers, not cached globally — acceptable at this scale.

## Security Considerations

- All user input is inserted into the DOM via `textContent` (not `innerHTML`), preventing XSS injection.
- No external data sources are fetched at runtime beyond the Chart.js CDN script.
- `amount` is always parsed with `parseFloat` and validated before storage, preventing numeric overflow surprises.
- LocalStorage is origin-scoped by the browser — data is isolated to this domain.

## Dependencies

| Dependency | Version | Source | Purpose |
|---|---|---|---|
| Chart.js | 4.4.0 | CDN (`cdn.jsdelivr.net`) | Pie chart rendering |
| HTML5 LocalStorage | Browser built-in | — | Client-side data persistence |
| `crypto.randomUUID()` | Browser built-in | — | Unique transaction ID generation |

No npm packages, no build tools, no transpilation — the project runs directly in any modern browser.
