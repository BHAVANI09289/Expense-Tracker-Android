/*
 * ClearSpend — Simulated Expense Tracker
 * File: js/data.js
 * Purpose: Pure synthetic sample dataset (Oct–Dec 2026), category metadata,
 *          budget defaults, and pure calculation helpers.
 * License: Original simulated data created solely for this project.
 *          No real personal, banking, or third-party proprietary records.
 */

(function (global) {
  "use strict";

  const SIMULATED_TODAY = "2026-12-27";

  const CURRENCIES = {
    USD: { code: "USD", symbol: "$", label: "US Dollar ($)" },
    INR: { code: "INR", symbol: "₹", label: "Indian Rupee (₹)" },
    EUR: { code: "EUR", symbol: "€", label: "Euro (€)" }
  };

  const PAYMENT_METHODS = ["Debit", "Credit", "UPI", "Cash"];

  const CATEGORIES = [
    { id: "food", name: "Food & Dining", short: "Food", color: "#0F766E", softLight: "#CCFBF1", softDark: "#134E4A", inkLight: "#115E59", inkDark: "#99F6E4" },
    { id: "housing", name: "Housing", short: "Housing", color: "#1D4ED8", softLight: "#DBEAFE", softDark: "#1E3A8A", inkLight: "#1E40AF", inkDark: "#BFDBFE" },
    { id: "transport", name: "Transport", short: "Transit", color: "#B45309", softLight: "#FEF3C7", softDark: "#78350F", inkLight: "#92400E", inkDark: "#FDE68A" },
    { id: "utilities", name: "Utilities", short: "Bills", color: "#0369A1", softLight: "#E0F2FE", softDark: "#0C4A6E", inkLight: "#075985", inkDark: "#BAE6FD" },
    { id: "shopping", name: "Shopping", short: "Shop", color: "#9D174D", softLight: "#FCE7F3", softDark: "#831843", inkLight: "#831843", inkDark: "#FBCFE8" },
    { id: "health", name: "Health", short: "Health", color: "#15803D", softLight: "#DCFCE7", softDark: "#14532D", inkLight: "#166534", inkDark: "#BBF7D0" },
    { id: "entertainment", name: "Entertainment", short: "Fun", color: "#6D28D9", softLight: "#EDE9FE", softDark: "#4C1D95", inkLight: "#5B21B6", inkDark: "#DDD6FE" }
  ];

  const MONTHS = [
    { id: "2026-10", label: "Oct 2026", days: 31 },
    { id: "2026-11", label: "Nov 2026", days: 30 },
    { id: "2026-12", label: "Dec 2026", days: 31 }
  ];

  const DEFAULT_BUDGETS = {
    monthly: 2400,
    categories: {
      food: 420,
      housing: 950,
      transport: 180,
      utilities: 160,
      shopping: 260,
      health: 150,
      entertainment: 160
    }
  };

  // All entries below are 100% synthetic placeholder transactions using generic names.
  const DEFAULT_TRANSACTIONS = [
    // December 2026 (Current simulated month, up to Dec 27)
    { id: "tx-101", title: "Fresh Market Groceries", category: "food", amount: 64.80, date: "2026-12-27", method: "Debit", note: "Weekly produce and staples", recurring: false },
    { id: "tx-102", title: "Metro Rail Pass Reload", category: "transport", amount: 32.00, date: "2026-12-26", method: "UPI", note: "Commuter card top-up", recurring: false },
    { id: "tx-103", title: "Corner Roasters Cafe", category: "food", amount: 11.40, date: "2026-12-26", method: "Credit", note: "Coffee and sandwich", recurring: false },
    { id: "tx-104", title: "City Pharmacy Refill", category: "health", amount: 28.50, date: "2026-12-24", method: "Debit", note: "Monthly vitamins and supplies", recurring: false },
    { id: "tx-105", title: "StreamBox Monthly Plan", category: "entertainment", amount: 14.99, date: "2026-12-22", method: "Credit", note: "Simulated media subscription", recurring: true },
    { id: "tx-106", title: "Winter Knit Sweater", category: "shopping", amount: 74.00, date: "2026-12-21", method: "Credit", note: "Seasonal clothing", recurring: false },
    { id: "tx-107", title: "Electric Grid Utility", category: "utilities", amount: 88.25, date: "2026-12-20", method: "Debit", note: "December electricity bill", recurring: true },
    { id: "tx-108", title: "Green Bowl Kitchen", category: "food", amount: 24.60, date: "2026-12-19", method: "UPI", note: "Dinner with roommate", recurring: false },
    { id: "tx-109", title: "Cinema Tickets (2x)", category: "entertainment", amount: 31.00, date: "2026-12-18", method: "Credit", note: "Weekend matinee", recurring: false },
    { id: "tx-110", title: "Fiber Broadband Service", category: "utilities", amount: 49.00, date: "2026-12-15", method: "Debit", note: "Home internet plan", recurring: true },
    { id: "tx-111", title: "RideShare Airport Trip", category: "transport", amount: 46.50, date: "2026-12-14", method: "Credit", note: "Early morning pickup", recurring: false },
    { id: "tx-112", title: "Bulk Pantry Store", category: "food", amount: 98.35, date: "2026-12-12", method: "Debit", note: "Monthly household restock", recurring: false },
    { id: "tx-113", title: "Bookshop Paperback Set", category: "entertainment", amount: 38.00, date: "2026-12-11", method: "Cash", note: "Fiction and design handbook", recurring: false },
    { id: "tx-114", title: "Desk Lamp & Cables", category: "shopping", amount: 52.90, date: "2026-12-09", method: "Credit", note: "Home office setup", recurring: false },
    { id: "tx-115", title: "Dental Checkup Copay", category: "health", amount: 65.00, date: "2026-12-07", method: "Debit", note: "Routine semi-annual visit", recurring: false },
    { id: "tx-116", title: "Noodle House Lunch", category: "food", amount: 18.75, date: "2026-12-05", method: "UPI", note: "Quick workday meal", recurring: false },
    { id: "tx-117", title: "City Bus Day Tickets", category: "transport", amount: 14.00, date: "2026-12-04", method: "Cash", note: "Errands across town", recurring: false },
    { id: "tx-118", title: "Oakridge Apt Rent", category: "housing", amount: 950.00, date: "2026-12-01", method: "Debit", note: "Monthly apartment lease", recurring: true },
    { id: "tx-119", title: "Bakery Morning Treats", category: "food", amount: 12.20, date: "2026-12-01", method: "Cash", note: "Croissants and bread", recurring: false },

    // November 2026 (Simulated history)
    { id: "tx-201", title: "Oakridge Apt Rent", category: "housing", amount: 950.00, date: "2026-11-01", method: "Debit", note: "Monthly apartment lease", recurring: true },
    { id: "tx-202", title: "Fresh Market Groceries", category: "food", amount: 214.40, date: "2026-11-08", method: "Debit", note: "Bi-weekly food runs", recurring: false },
    { id: "tx-203", title: "Fiber Broadband Service", category: "utilities", amount: 49.00, date: "2026-11-15", method: "Debit", note: "Home internet plan", recurring: true },
    { id: "tx-204", title: "Electric Grid Utility", category: "utilities", amount: 79.60, date: "2026-11-20", method: "Debit", note: "November electricity bill", recurring: true },
    { id: "tx-205", title: "Metro Rail Monthly Pass", category: "transport", amount: 112.00, date: "2026-11-03", method: "UPI", note: "Commuter pass", recurring: true },
    { id: "tx-206", title: "Running Shoes", category: "shopping", amount: 128.00, date: "2026-11-17", method: "Credit", note: "Annual footwear replacement", recurring: false },
    { id: "tx-207", title: "StreamBox Monthly Plan", category: "entertainment", amount: 14.99, date: "2026-11-22", method: "Credit", note: "Simulated media subscription", recurring: true },
    { id: "tx-208", title: "Acoustic Concert Night", category: "entertainment", amount: 64.00, date: "2026-11-25", method: "Credit", note: "Local hall ticket", recurring: false },
    { id: "tx-209", title: "Harvest Bistro Dinner", category: "food", amount: 142.80, date: "2026-11-27", method: "Credit", note: "Holiday meal with friends", recurring: false },
    { id: "tx-210", title: "Clinic Lab Screening", category: "health", amount: 82.00, date: "2026-11-12", method: "Debit", note: "Annual wellness panel", recurring: false },

    // October 2026 (Simulated history)
    { id: "tx-301", title: "Oakridge Apt Rent", category: "housing", amount: 950.00, date: "2026-10-01", method: "Debit", note: "Monthly apartment lease", recurring: true },
    { id: "tx-302", title: "Fresh Market Groceries", category: "food", amount: 308.50, date: "2026-10-14", method: "Debit", note: "October groceries total", recurring: false },
    { id: "tx-303", title: "Fiber Broadband Service", category: "utilities", amount: 49.00, date: "2026-10-15", method: "Debit", note: "Home internet plan", recurring: true },
    { id: "tx-304", title: "Electric Grid Utility", category: "utilities", amount: 74.10, date: "2026-10-20", method: "Debit", note: "October electricity bill", recurring: true },
    { id: "tx-305", title: "Metro Rail & Rideshare", category: "transport", amount: 138.40, date: "2026-10-19", method: "Credit", note: "Transit and weekend rides", recurring: false },
    { id: "tx-306", title: "Home Supplies Bundle", category: "shopping", amount: 186.00, date: "2026-10-22", method: "Credit", note: "Kitchen cookware", recurring: false },
    { id: "tx-307", title: "StreamBox Monthly Plan", category: "entertainment", amount: 14.99, date: "2026-10-22", method: "Credit", note: "Simulated media subscription", recurring: true },
    { id: "tx-308", title: "Museum & Coffee Day", category: "entertainment", amount: 48.00, date: "2026-10-26", method: "Cash", note: "Weekend outing", recurring: false },
    { id: "tx-309", title: "Pharmacy First Aid", category: "health", amount: 41.20, date: "2026-10-09", method: "UPI", note: "Over-the-counter kit", recurring: false }
  ];

  // Additional simulated transactions used to demonstrate the Over-Budget Warning state.
  const OVER_BUDGET_EXTRAS = [
    { id: "tx-ov1", title: "Emergency Appliance Repair", category: "shopping", amount: 340.00, date: "2026-12-27", method: "Credit", note: "Simulated over-budget demo item", recurring: false },
    { id: "tx-ov2", title: "Holiday Group Dinner", category: "food", amount: 235.00, date: "2026-12-26", method: "Credit", note: "Simulated over-budget demo item", recurring: false },
    { id: "tx-ov3", title: "Weekend Intercity Train", category: "transport", amount: 145.00, date: "2026-12-25", method: "UPI", note: "Simulated over-budget demo item", recurring: false }
  ];

  function getCategory(id) {
    return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
  }

  function formatMoney(amount, currencyCode, options) {
    const cur = CURRENCIES[currencyCode] || CURRENCIES.USD;
    const opts = options || {};
    const abs = Math.abs(Number(amount) || 0);
    const decimals = opts.compact && abs >= 100 && Number.isInteger(abs) ? 0 : 2;
    const formatted = abs.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
    const sign = amount < 0 ? "-" : opts.plus && amount > 0 ? "+" : "";
    return sign + cur.symbol + formatted;
  }

  function filterByMonth(transactions, monthId) {
    return transactions.filter((tx) => typeof tx.date === "string" && tx.date.startsWith(monthId));
  }

  function sumAmounts(transactions) {
    return Number(
      transactions.reduce((acc, tx) => acc + (Number(tx.amount) || 0), 0).toFixed(2)
    );
  }

  function groupTotalsByCategory(transactions) {
    const map = {};
    CATEGORIES.forEach((c) => {
      map[c.id] = 0;
    });
    transactions.forEach((tx) => {
      if (Object.prototype.hasOwnProperty.call(map, tx.category)) {
        map[tx.category] = Number((map[tx.category] + (Number(tx.amount) || 0)).toFixed(2));
      }
    });
    return map;
  }

  function computeBudgetStatus(spent, limit) {
    const safeLimit = Number(limit) > 0 ? Number(limit) : 0;
    const pct = safeLimit > 0 ? (Number(spent) / safeLimit) * 100 : 0;
    let level = "ok";
    let label = "On track";
    if (pct >= 100) {
      level = "danger";
      label = "Over budget";
    } else if (pct >= 75) {
      level = "warning";
      label = "Near limit";
    }
    return {
      spent: Number((Number(spent) || 0).toFixed(2)),
      limit: Number(safeLimit.toFixed(2)),
      remaining: Number((safeLimit - (Number(spent) || 0)).toFixed(2)),
      percent: Number(pct.toFixed(1)),
      level,
      label
    };
  }

  function computeDaysStats(monthId) {
    const meta = MONTHS.find((m) => m.id === monthId) || { days: 30 };
    if (monthId === SIMULATED_TODAY.slice(0, 7)) {
      const elapsed = Number(SIMULATED_TODAY.slice(8, 10));
      return { elapsed, remaining: Math.max(meta.days - elapsed, 0), total: meta.days };
    }
    return { elapsed: meta.days, remaining: 0, total: meta.days };
  }

  function computeLast7DaysSeries(transactions, anchorDate) {
    const anchor = new Date((anchorDate || SIMULATED_TODAY) + "T12:00:00Z");
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(anchor);
      d.setUTCDate(anchor.getUTCDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }).slice(0, 3);
      const dayTotal = sumAmounts(transactions.filter((tx) => tx.date === iso));
      result.push({ date: iso, label, total: dayTotal });
    }
    return result;
  }

  function validateTransactionInput(input) {
    const errors = {};
    const title = String(input.title || "").trim();
    const amount = Number(input.amount);
    const date = String(input.date || "").trim();

    if (!title) {
      errors.title = "Enter a merchant or expense title.";
    } else if (title.length > 60) {
      errors.title = "Keep the title under 60 characters.";
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      errors.amount = "Enter an amount greater than 0.";
    } else if (amount > 999999) {
      errors.amount = "Amount exceeds the simulated demo cap (999,999).";
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      errors.date = "Choose a valid date (YYYY-MM-DD).";
    }

    if (!CATEGORIES.some((c) => c.id === input.category)) {
      errors.category = "Select a category.";
    }

    if (!PAYMENT_METHODS.includes(input.method)) {
      errors.method = "Select a payment method.";
    }

    return { valid: Object.keys(errors).length === 0, errors };
  }

  function buildCsv(transactions) {
    const header = ["ID", "Date", "Title", "Category", "Method", "Amount", "Recurring", "Note"];
    const escapeCell = (val) => {
      const s = String(val === undefined || val === null ? "" : val);
      if (/[",\n]/.test(s)) {
        return '"' + s.replace(/"/g, '""') + '"';
      }
      return s;
    };
    const rows = transactions
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((tx) => [
        tx.id,
        tx.date,
        tx.title,
        getCategory(tx.category).name,
        tx.method,
        Number(tx.amount).toFixed(2),
        tx.recurring ? "Yes" : "No",
        tx.note || ""
      ].map(escapeCell).join(","));
    return [header.join(","), ...rows].join("\n");
  }

  global.ClearSpendData = {
    SIMULATED_TODAY,
    CURRENCIES,
    PAYMENT_METHODS,
    CATEGORIES,
    MONTHS,
    DEFAULT_BUDGETS,
    DEFAULT_TRANSACTIONS,
    OVER_BUDGET_EXTRAS,
    getCategory,
    formatMoney,
    filterByMonth,
    sumAmounts,
    groupTotalsByCategory,
    computeBudgetStatus,
    computeDaysStats,
    computeLast7DaysSeries,
    validateTransactionInput,
    buildCsv
  };
})(typeof window !== "undefined" ? window : globalThis);
