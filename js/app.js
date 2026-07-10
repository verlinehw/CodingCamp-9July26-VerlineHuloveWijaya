/**
 * Expense & Budget Visualizer — app.js
 * Vanilla JS, no imports/exports, runs directly in the browser.
 */

// ─────────────────────────────────────────────
// STATE MANAGER
// ─────────────────────────────────────────────

/** @type {import('./app').Transaction[]} */
let transactions = [];

/**
 * Reads the persisted transactions array from localStorage.
 * Returns [] on any parse/validation failure — never throws.
 * @returns {Transaction[]}
 */
function loadTransactions() {
  try {
    const raw = localStorage.getItem('expense_transactions');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

/**
 * Serialises the transactions array to localStorage.
 * Logs a console warning on failure; never mutates the in-memory array.
 * @param {Transaction[]} txns
 */
function saveTransactions(txns) {
  try {
    localStorage.setItem('expense_transactions', JSON.stringify(txns));
  } catch (e) {
    console.warn('Failed to save transactions to localStorage:', e);
  }
}

/**
 * Appends a transaction to the module-level array and persists it.
 * @param {Transaction} transaction
 */
function addTransaction(transaction) {
  transactions.push(transaction);
  saveTransactions(transactions);
}

/**
 * Removes the transaction with the given ID from the module-level array
 * and persists the updated list. If the ID is absent, empty, or unmatched
 * the array is left unchanged.
 * @param {string} id
 */
function deleteTransaction(id) {
  if (!id) return;
  transactions = transactions.filter(t => t.id !== id);
  saveTransactions(transactions);
}

// ─────────────────────────────────────────────
// FORM CONTROLLER
// ─────────────────────────────────────────────

const VALID_CATEGORIES = ['Food', 'Transport', 'Fun'];
const MAX_AMOUNT = 999999999.99;

/**
 * Pure validation function — no DOM side-effects.
 * @param {string} name
 * @param {string} amount
 * @param {string} category
 * @returns {{ valid: boolean, errors: { itemName: string|null, amount: string|null, category: string|null } }}
 */
function validateForm(name, amount, category) {
  const errors = { itemName: null, amount: null, category: null };
  let valid = true;

  // Item name
  if (name === '') {
    errors.itemName = 'Item name is required.';
    valid = false;
  }

  // Amount
  const parsed = parseFloat(amount);
  if (
    amount === '' ||
    isNaN(parsed) ||
    !isFinite(parsed) ||
    parsed <= 0 ||
    parsed > MAX_AMOUNT
  ) {
    errors.amount = 'Enter a valid amount greater than 0.';
    valid = false;
  }

  // Category
  if (!VALID_CATEGORIES.includes(category)) {
    errors.category = 'Please select a category.';
    valid = false;
  }

  return { valid, errors };
}

/**
 * Builds a new Transaction object from validated inputs.
 * Generates a UUID and checks for collision, regenerating if needed.
 * @param {string} name
 * @param {string} amount
 * @param {string} category
 * @returns {Transaction}
 */
function createTransaction(name, amount, category) {
  let id;
  // Guard against ID collision (astronomically unlikely but required by spec)
  do {
    id = crypto.randomUUID();
  } while (transactions.some(t => t.id === id));

  return {
    id,
    name,
    amount: parseFloat(parseFloat(amount).toFixed(2)),
    category,
    date: new Date().toISOString(),
  };
}

/**
 * Displays validation error messages next to form fields.
 * Uses textContent — never innerHTML.
 * @param {{ itemName: string|null, amount: string|null, category: string|null }} errors
 */
function showErrors(errors) {
  document.getElementById('itemNameError').textContent = errors.itemName || '';
  document.getElementById('amountError').textContent   = errors.amount   || '';
  document.getElementById('categoryError').textContent = errors.category || '';
}

/**
 * Clears all three inline error spans.
 */
function clearErrors() {
  document.getElementById('itemNameError').textContent = '';
  document.getElementById('amountError').textContent   = '';
  document.getElementById('categoryError').textContent = '';
}

/**
 * Resets the form fields and clears error messages.
 */
function resetForm() {
  document.getElementById('expenseForm').reset();
  clearErrors();
}

/**
 * Submit handler for #expenseForm.
 * Validates, creates, persists, and re-renders on success.
 * @param {SubmitEvent} event
 */
function handleFormSubmit(event) {
  event.preventDefault();

  const name     = document.getElementById('itemName').value.trim();
  const amount   = document.getElementById('amount').value.trim();
  const category = document.getElementById('category').value;

  const { valid, errors } = validateForm(name, amount, category);

  if (!valid) {
    showErrors(errors);
    return;
  }

  clearErrors();

  const transaction = createTransaction(name, amount, category);
  addTransaction(transaction);
  renderTransactionList(transactions);
  updateBalance(transactions);
  if (chartInstance) updateChart(transactions);
  resetForm();
}

// ─────────────────────────────────────────────
// TRANSACTION LIST RENDERER
// ─────────────────────────────────────────────

/**
 * Builds a single <li> element for a transaction.
 * All user data is inserted via textContent — never innerHTML.
 * @param {Transaction} transaction
 * @returns {HTMLLIElement}
 */
function createTransactionItem(transaction) {
  const li = document.createElement('li');
  li.className = 'transaction-item';

  // Info block
  const info = document.createElement('div');
  info.className = 'transaction-info';

  const nameSpan = document.createElement('span');
  nameSpan.className = 'transaction-name';
  nameSpan.textContent = transaction.name;

  const metaSpan = document.createElement('span');
  metaSpan.className = 'transaction-meta';
  metaSpan.textContent =
    transaction.category + ' · ' + new Date(transaction.date).toLocaleDateString();

  info.appendChild(nameSpan);
  info.appendChild(metaSpan);

  // Amount
  const amountSpan = document.createElement('span');
  amountSpan.className = 'transaction-amount';
  amountSpan.textContent = formatCurrency(transaction.amount);

  // Delete button
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'btn-delete';
  deleteBtn.dataset.id = transaction.id;
  deleteBtn.textContent = '×';
  deleteBtn.setAttribute('aria-label', 'Delete ' + transaction.name);

  li.appendChild(info);
  li.appendChild(amountSpan);
  li.appendChild(deleteBtn);

  return li;
}

/**
 * Clears and re-renders #transactionList from the given array.
 * Attaches a single delegated click listener for delete buttons.
 * @param {Transaction[]} txns
 */
function renderTransactionList(txns) {
  const list = document.getElementById('transactionList');

  // Remove old delegated listener by replacing the node with a clone
  const freshList = list.cloneNode(false); // shallow clone — no children
  list.parentNode.replaceChild(freshList, list);

  // Attach ONE delegated delete listener
  freshList.addEventListener('click', function handleDeleteClick(event) {
    const btn = event.target.closest('.btn-delete');
    if (!btn) return;

    const id = btn.dataset.id;
    if (!id) return;

    // Guard: only act if ID actually exists in the current array
    if (!transactions.some(t => t.id === id)) return;

    deleteTransaction(id);
    renderTransactionList(transactions);
    updateBalance(transactions);
    if (chartInstance) updateChart(transactions);
  });

  // Render items
  txns.forEach(tx => freshList.appendChild(createTransactionItem(tx)));

  toggleEmptyState(txns.length === 0);
}

/**
 * Shows or hides the empty-state message below the transaction list.
 * @param {boolean} isEmpty
 */
function toggleEmptyState(isEmpty) {
  document.getElementById('emptyState').style.display = isEmpty ? 'block' : 'none';
}

// ─────────────────────────────────────────────
// BALANCE DISPLAY
// ─────────────────────────────────────────────

/**
 * Formats a number as a USD dollar string with two decimal places.
 * @param {number} amount
 * @returns {string}  e.g. "$12.50"
 */
function formatCurrency(amount) {
  return '$' + amount.toFixed(2);
}

/**
 * Sums all transaction amounts and updates #totalBalance.
 * @param {Transaction[]} txns
 */
function updateBalance(txns) {
  const total = txns.reduce((sum, t) => sum + t.amount, 0);
  document.getElementById('totalBalance').textContent = formatCurrency(total);
}

// ─────────────────────────────────────────────
// CHART CONTROLLER
// ─────────────────────────────────────────────

/** @type {Chart|null} */
let chartInstance = null;

/**
 * Aggregates transaction amounts by category.
 * @param {Transaction[]} txns
 * @returns {{ Food: number, Transport: number, Fun: number }}
 */
function getCategoryTotals(txns) {
  const totals = { Food: 0, Transport: 0, Fun: 0 };
  for (const t of txns) {
    if (Object.prototype.hasOwnProperty.call(totals, t.category)) {
      totals[t.category] += t.amount;
    }
  }
  return totals;
}

/**
 * Shows or hides the chart empty-state message, toggling the canvas visibility.
 * @param {boolean} isEmpty
 */
function toggleChartEmptyState(isEmpty) {
  document.getElementById('chartEmptyState').style.display = isEmpty ? 'block' : 'none';
  document.getElementById('expenseChart').style.display    = isEmpty ? 'none'  : 'block';
}

/**
 * Creates the Chart.js pie chart instance (called once on init).
 * Sets the module-level chartInstance variable.
 */
function initChart() {
  const ctx = document.getElementById('expenseChart').getContext('2d');
  chartInstance = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: ['Food', 'Transport', 'Fun'],
      datasets: [
        {
          data: [0, 0, 0],
          backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56'],
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${formatCurrency(ctx.parsed)}`,
          },
        },
      },
    },
  });
}

/**
 * Updates the chart dataset with the latest category totals and re-renders.
 * @param {Transaction[]} txns
 */
function updateChart(txns) {
  const totals = getCategoryTotals(txns);
  chartInstance.data.datasets[0].data = [totals.Food, totals.Transport, totals.Fun];
  chartInstance.update();
  toggleChartEmptyState(txns.length === 0);
}

// ─────────────────────────────────────────────
// APP INITIALISATION
// ─────────────────────────────────────────────

/**
 * Bootstraps the application:
 *  1. Loads persisted data
 *  2. Renders the transaction list and balance
 *  3. Initialises the chart (gracefully degrades if Chart.js is absent)
 *  4. Registers the form submit listener
 */
function init() {
  transactions = loadTransactions();

  renderTransactionList(transactions);
  updateBalance(transactions);

  try {
    initChart();
  } catch (e) {
    console.warn('Chart.js failed to load or initialise:', e);
    document.getElementById('chartEmptyState').style.display = 'block';
  }

  if (chartInstance) updateChart(transactions);

  document.getElementById('expenseForm').addEventListener('submit', handleFormSubmit);
}

document.addEventListener('DOMContentLoaded', init);
