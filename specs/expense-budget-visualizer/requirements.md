# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side single-page application built with plain HTML, CSS, and Vanilla JavaScript. It allows users to log personal expenses by item name, amount, and category (Food, Transport, Fun), view a scrollable transaction list, see a running total balance, and explore spending distribution via a live-updating Chart.js pie chart. All data persists in the browser's LocalStorage with no backend, no frameworks, and no build step required.

## Glossary

- **App**: The Expense & Budget Visualizer single-page application.
- **Transaction**: A single expense record containing a unique ID, item name, amount, category, and ISO 8601 date.
- **Transaction_List**: The scrollable `#transactionList` DOM element that displays all recorded transactions.
- **Form**: The `#expenseForm` HTML form used to enter new expense data.
- **Validator**: The `validateForm` function responsible for checking user input before a transaction is created.
- **State_Manager**: The module-level logic (backed by `transactions[]`) that holds the in-memory state and syncs with LocalStorage.
- **Balance_Display**: The `#totalBalance` DOM element showing the cumulative sum of all transaction amounts.
- **Chart_Controller**: The Chart.js-backed component that renders and updates the pie chart (`#expenseChart`).
- **LocalStorage**: The browser's built-in `localStorage` API used for client-side data persistence under the key `"expense_transactions"`.
- **Category**: One of the three allowed expense classifications: `"Food"`, `"Transport"`, or `"Fun"`.
- **CategoryTotals**: An object with keys `Food`, `Transport`, and `Fun` mapping to their respective summed amounts.
- **ErrorMap**: An object with keys `itemName`, `amount`, and `category` containing an error string or `null`.

---

## Requirements

### Requirement 1: Expense Input Form

**User Story:** As a user, I want to fill in an expense form with an item name, amount, and category, so that I can record what I spent and on what.

#### Acceptance Criteria

1. THE Form SHALL contain an item name text field (maximum 100 characters), a numeric amount field, and a category selector with options `"Food"`, `"Transport"`, and `"Fun"`.
2. WHEN the user submits the Form with an item name field that is empty or contains only whitespace characters, THE Validator SHALL set `errors.itemName` to a non-empty error message and `valid` to `false`.
3. WHEN the user submits the Form with an amount that is empty, non-numeric, less than or equal to zero, or greater than `999,999,999.99`, THE Validator SHALL set `errors.amount` to a non-empty error message and `valid` to `false`.
4. WHEN the user submits the Form with a category value that is not one of `"Food"`, `"Transport"`, or `"Fun"`, THE Validator SHALL set `errors.category` to a non-empty error message and `valid` to `false`.
5. WHEN the Form fails validation, THE Form SHALL display each error message inline next to the corresponding field without resetting the field values.
6. WHEN the Form passes validation, THE App SHALL create a new Transaction with a unique ID, the trimmed item name, the amount rounded to two decimal places, the selected category, and an ISO 8601 timestamp.
7. WHEN a new Transaction is successfully created, THE Form SHALL clear all input fields and error messages.
8. IF the Form passes validation but Transaction creation fails for any reason, THEN THE Form SHALL display a generic error message and SHALL NOT clear the input fields.

---

### Requirement 2: Transaction List Display

**User Story:** As a user, I want to view all my recorded expenses in a list, so that I can review what I have spent.

#### Acceptance Criteria

1. THE Transaction_List SHALL display all current Transactions, each showing the item name, amount formatted as `$X.XX`, category, a human-readable date derived from the ISO 8601 timestamp, and a delete button.
2. WHEN the Transaction_List is rendered with a given `transactions` array, THE Transaction_List SHALL contain exactly one list item per Transaction in the array.
3. WHEN there are no Transactions, THE App SHALL display an empty-state message inside the Transaction_List area.
4. WHILE there is at least one Transaction, THE App SHALL hide the empty-state message.

---

### Requirement 3: Delete Transaction

**User Story:** As a user, I want to delete an individual expense from the list, so that I can correct mistakes or remove unwanted entries.

#### Acceptance Criteria

1. WHEN the user clicks the delete button on a Transaction list item, THE State_Manager SHALL remove the Transaction with the matching ID from the `transactions` array.
2. WHEN a Transaction is deleted, THE Transaction_List SHALL re-render to reflect the updated array.
3. WHEN a Transaction is deleted, THE Balance_Display SHALL update to show the sum of all remaining Transaction amounts formatted as `$X.XX`.
4. WHEN a Transaction is deleted, THE Chart_Controller SHALL update the pie chart to reflect the new category totals.
5. IF the delete button's `data-id` attribute is absent, empty, or does not match any Transaction ID, THEN THE State_Manager SHALL leave the `transactions` array unchanged, THE Transaction_List SHALL not re-render, THE Balance_Display SHALL not change, and THE Chart_Controller SHALL not update the pie chart.

---

### Requirement 4: Total Balance Display

**User Story:** As a user, I want to see a running total of all my expenses, so that I know how much I have spent overall.

#### Acceptance Criteria

1. THE Balance_Display SHALL show the sum of all Transaction amounts, rounded to two decimal places, formatted as a string matching `$<digits>.<two digits>` (e.g., `"$12.50"`).
2. WHEN a new Transaction is added, THE Balance_Display SHALL update within the same synchronous update cycle to include the new amount.
3. WHEN a Transaction is deleted, THE Balance_Display SHALL update within the same synchronous update cycle to exclude the deleted amount.
4. WHEN there are no Transactions, THE Balance_Display SHALL display `"$0.00"`.
5. THE Balance_Display SHALL always show a value greater than or equal to `$0.00`.

---

### Requirement 5: Pie Chart Visualization

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand where my money is going.

#### Acceptance Criteria

1. THE Chart_Controller SHALL render a pie chart with three segments labelled `"Food"`, `"Transport"`, and `"Fun"`, each sized proportionally to the sum of Transaction amounts in that category; categories with a sum of zero SHALL be rendered as zero-sized segments and SHALL remain present in the dataset.
2. WHEN a new Transaction is added, THE Chart_Controller SHALL update the pie chart within the same synchronous update cycle to reflect the new category totals.
3. WHEN a Transaction is deleted, THE Chart_Controller SHALL update the pie chart within the same synchronous update cycle to reflect the new category totals.
4. THE Chart_Controller SHALL always return a CategoryTotals object with all three keys (`Food`, `Transport`, `Fun`) present and initialized to a value greater than or equal to zero.
5. IF there are no Transactions, THEN THE Chart_Controller SHALL display the chart empty-state message and hide the pie chart canvas.
6. WHILE there is at least one Transaction, THE Chart_Controller SHALL hide the chart empty-state message and show the pie chart canvas.

---

### Requirement 6: LocalStorage Persistence

**User Story:** As a user, I want my expense data to be saved in the browser, so that my transactions are still there when I reload or revisit the page.

#### Acceptance Criteria

1. WHEN a Transaction is added, THE State_Manager SHALL persist the full transactions dataset to browser storage so that a subsequent page reload restores all previously added Transactions.
2. WHEN a Transaction is deleted, THE State_Manager SHALL persist the updated transactions dataset to browser storage so that a subsequent page reload reflects the deletion.
3. WHEN the App initializes, THE State_Manager SHALL restore all previously persisted Transactions and make them available as the in-memory transactions array before any UI rendering occurs.
4. IF the persisted transactions data is absent, contains malformed data, or contains structurally invalid entries (e.g., missing required fields), THEN THE State_Manager SHALL initialize the transactions array to an empty array without throwing an error.
5. THE State_Manager SHALL guarantee that for any valid transactions array `t`, persisting `t` and then restoring it returns an array containing the same Transactions in the same order, with identical IDs, names, amounts, categories, and dates.
6. IF a persistence write operation fails (e.g., storage quota exceeded), THEN THE State_Manager SHALL log a console warning and THE in-memory transactions array SHALL remain unchanged so that the UI continues to reflect the correct state for the current session.

---

### Requirement 7: Application Initialization

**User Story:** As a user, I want the app to load my previous data automatically when I open the page, so that I can continue where I left off without any manual steps.

#### Acceptance Criteria

1. WHEN the `DOMContentLoaded` event fires, THE App SHALL load persisted transactions from browser storage (returning an empty array if storage is absent or invalid), render the Transaction_List, update the Balance_Display, initialize the Chart_Controller, and update the pie chart.
2. WHEN the `DOMContentLoaded` event fires, THE App SHALL register a `submit` event listener on the Form so that subsequent user submissions are handled correctly.
3. IF the `Chart` global is undefined at `DOMContentLoaded`, THEN THE App SHALL log a console warning, THE chart canvas SHALL not be initialized, and THE `#chartEmptyState` message SHALL be visible while THE Transaction_List, Form, and Balance_Display remain fully functional.

---

### Requirement 8: Data Integrity and Security

**User Story:** As a user, I want my data to be handled safely, so that my browser is not exposed to script injection or data corruption.

#### Acceptance Criteria

1. THE App SHALL insert all user-supplied text (item name, category, amount) into the DOM exclusively via `textContent` assignments, never via `innerHTML` or equivalent raw HTML injection, preventing cross-site scripting.
2. THE Validator SHALL parse all amount inputs with `parseFloat` and reject any value that is non-numeric, `NaN`, `Infinity`, `-Infinity`, zero, or negative before any Transaction is stored.
3. THE App SHALL generate a unique ID for each Transaction using `crypto.randomUUID()` or an equivalent mechanism, and SHALL verify at creation time that the generated ID does not already exist in the current `transactions` array; if a collision is detected, THE App SHALL regenerate the ID before storing the Transaction.
