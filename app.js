/*
 * ClearSpend — Interactive Screen Design Prototype
 * File: js/app.js
 * License: Original application logic written for this simulated project.
 *          Runs completely offline with localStorage persistence.
 */

(function () {
  "use strict";

  const D = window.ClearSpendData;
  const I = window.ClearSpendIcons;
  const C = window.ClearSpendCharts;

  const STORAGE_KEY = "clearspend_simulated_state_v1";

  const SCREEN_META = [
    {
      id: "onboarding",
      code: "S1",
      name: "Welcome Setup",
      summary: "First-run screen setting expectations around simulated local data, currency display, and monthly target.",
      decisions: [
        "No account creation or bank login required — matches simulated local-only scope.",
        "Explicitly states simulated data stays in the browser.",
        "Single primary action routes straight to the Home Dashboard."
      ]
    },
    {
      id: "dashboard",
      code: "S2",
      name: "Home Dashboard",
      summary: "At-a-glance monthly budget health, 7-day spending rhythm, alerts, and recent activity.",
      decisions: [
        "Remaining budget leads the visual hierarchy instead of raw spent totals.",
        "Progress bar switches semantic color at 75% (amber) and 100% (red) with text badges.",
        "Simulated reference date (Dec 27, 2026) powers Days Left and Daily Average."
      ]
    },
    {
      id: "transactions",
      code: "S3",
      name: "Transactions",
      summary: "Searchable, filterable ledger grouped by date with payment tags, CSV export, and empty state.",
      decisions: [
        "Horizontal category chips reduce taps on mobile viewports.",
        "Every row opens Edit/Detail directly so corrections take one tap.",
        "Dedicated empty state provides a clear recovery CTA instead of a blank list."
      ]
    },
    {
      id: "add",
      code: "S4",
      name: "Add / Edit Sheet",
      summary: "Focused entry form with large amount input, category picker, payment method, and inline validation.",
      decisions: [
        "Amount field is placed first with large tabular numerals for rapid thumb entry.",
        "Inline field validation prevents invalid zero/negative amounts before saving.",
        "Delete uses an inline confirmation panel instead of blocking browser alert/confirm dialogs."
      ]
    },
    {
      id: "budgets",
      code: "S5",
      name: "Budgets",
      summary: "Overall monthly target plus adjustable category caps with live utilization feedback.",
      decisions: [
        "Slider + numeric input supports both quick exploration and exact entry.",
        "Flags when sum of category caps exceeds the overall monthly target.",
        "Reuses the same 75% / 100% status badges as S2 for cross-screen consistency."
      ]
    },
    {
      id: "insights",
      code: "S6",
      name: "Insights",
      summary: "Category breakdown donut chart, 3-month trend comparison vs. budget cap, and plain-language takeaways.",
      decisions: [
        "Pure inline SVG charts avoid third-party chart libraries and stay crisp at any DPI.",
        "Interactive legend + donut slices help isolate individual category share.",
        "Takeaways translate charts into actionable text for faster comprehension."
      ]
    },
    {
      id: "settings",
      code: "S7",
      name: "Settings",
      summary: "Display preferences, theme, compact density, CSV export, over-budget test mode, and reset control.",
      decisions: [
        "Simulated persona ('Sam Rivera') is clearly labeled as synthetic.",
        "Includes one-click 'Load Over-Budget State' to verify alert UI.",
        "Full data reset restores the baseline dataset instantaneously."
      ]
    }
  ];

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createDefaultState() {
    return {
      studioView: "prototype",
      activeScreen: "dashboard",
      theme: "light",
      compact: false,
      currency: "USD",
      selectedMonth: "2026-12",
      startScreen: "dashboard",
      transactions: deepClone(D.DEFAULT_TRANSACTIONS),
      budgets: deepClone(D.DEFAULT_BUDGETS),
      searchQuery: "",
      filterCategory: "all",
      sortBy: "newest",
      selectedDonutCat: null,
      insightsRange: "month",
      editingTxId: null,
      confirmDelete: false,
      formDraft: {
        amount: "",
        title: "",
        category: "food",
        date: D.SIMULATED_TODAY,
        method: "Debit",
        note: "",
        recurring: false
      },
      formErrors: {},
      overBudgetLoaded: false
    };
  }

  function loadState() {
    const base = createDefaultState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const saved = JSON.parse(raw);
      return Object.assign(base, {
        theme: saved.theme === "dark" ? "dark" : "light",
        compact: Boolean(saved.compact),
        currency: D.CURRENCIES[saved.currency] ? saved.currency : "USD",
        selectedMonth: D.MONTHS.some((m) => m.id === saved.selectedMonth) ? saved.selectedMonth : "2026-12",
        startScreen: SCREEN_META.some((s) => s.id === saved.startScreen) ? saved.startScreen : "dashboard",
        transactions: Array.isArray(saved.transactions) && saved.transactions.length > 0 ? saved.transactions : deepClone(D.DEFAULT_TRANSACTIONS),
        budgets: saved.budgets && typeof saved.budgets.monthly === "number" ? saved.budgets : deepClone(D.DEFAULT_BUDGETS),
        overBudgetLoaded: Boolean(saved.overBudgetLoaded)
      });
    } catch (_err) {
      return base;
    }
  }

  let state = loadState();
  let toastTimer = null;

  function persistState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          theme: state.theme,
          compact: state.compact,
          currency: state.currency,
          selectedMonth: state.selectedMonth,
          startScreen: state.startScreen,
          transactions: state.transactions,
          budgets: state.budgets,
          overBudgetLoaded: state.overBudgetLoaded
        })
      );
    } catch (_err) {
      // Ignore storage quota errors in restricted contexts
    }
  }

  function escapeHtml(str) {
    return String(str === undefined || str === null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function fmt(amount, opts) {
    return D.formatMoney(amount, state.currency, opts);
  }

  function formatDateHeading(iso) {
    const d = new Date(iso + "T12:00:00Z");
    if (iso === D.SIMULATED_TODAY) {
      return "Today · Dec 27, 2026";
    }
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC"
    });
  }

  function showToast(message) {
    const el = document.getElementById("phone-toast");
    if (!el) return;
    el.innerHTML = I.icon("check", 16) + "<span>" + escapeHtml(message) + "</span>";
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function catAvatarStyle(catId) {
    const c = D.getCategory(catId);
    const bg = state.theme === "dark" ? c.softDark : c.softLight;
    const fg = state.theme === "dark" ? c.inkDark : c.inkLight;
    return "background:" + bg + ";color:" + fg + ";";
  }

  function renderTransactionRow(tx, interactive) {
    const cat = D.getCategory(tx.category);
    const tag = interactive ? 'button type="button" data-action="edit-tx" data-id="' + escapeHtml(tx.id) + '"' : "div";
    const closeTag = interactive ? "button" : "div";
    return (
      "<" + tag + ' class="tx-row">' +
        '<span class="cat-avatar" style="' + catAvatarStyle(tx.category) + '">' + I.icon(cat.id, 18) + "</span>" +
        '<span class="tx-main">' +
          '<span class="tx-title" style="display:block;">' + escapeHtml(tx.title) + "</span>" +
          '<span class="tx-meta">' +
            "<span>" + escapeHtml(cat.short) + "</span>" +
            "<span>·</span>" +
            "<span>" + escapeHtml(tx.method) + "</span>" +
            (tx.recurring ? '<span title="Recurring">' + I.icon("repeat", 11) + "</span>" : "") +
          "</span>" +
        "</span>" +
        '<span class="tx-amount tabular">-' + escapeHtml(fmt(tx.amount)) + "</span>" +
      "</" + closeTag + ">"
    );
  }

  function renderMonthSelect(interactive) {
    const options = D.MONTHS.map(
      (m) => '<option value="' + m.id + '"' + (m.id === state.selectedMonth ? " selected" : "") + ">" + m.label + "</option>"
    ).join("");
    return (
      '<select class="month-select" aria-label="Select month" ' +
      (interactive ? 'data-action="change-month"' : "disabled") +
      ">" + options + "</select>"
    );
  }

  // ============================
  // Screen Renderers (S1 – S7)
  // ============================

  function renderOnboardingScreen(interactive) {
    const currencyBtns = Object.values(D.CURRENCIES).map((c) =>
      '<button type="button" class="' + (state.currency === c.code ? "active" : "") + '" ' +
      (interactive ? 'data-action="set-currency" data-currency="' + c.code + '"' : "disabled") + ">" +
      escapeHtml(c.code + " " + c.symbol) + "</button>"
    ).join("");

    return (
      '<div class="onboard-wrap">' +
        '<div class="onboard-brand">' +
          '<div class="brand-mark">' + I.icon("wallet", 18) + "</div>" +
          '<div><div style="font-size:17px;font-weight:800;">ClearSpend</div><div style="font-size:11px;color:var(--text-muted);">Simulated Personal Tracker</div></div>' +
        "</div>" +
        '<div class="onboard-illustration">' +
          '<svg width="210" height="108" viewBox="0 0 210 108" role="img" aria-label="Abstract budget overview illustration">' +
            '<rect x="10" y="16" width="190" height="76" rx="14" fill="var(--bg-card)" stroke="var(--border)"/>' +
            '<rect x="26" y="34" width="66" height="10" rx="5" fill="var(--primary)"/>' +
            '<rect x="26" y="54" width="110" height="8" rx="4" fill="var(--chart-bar)"/>' +
            '<rect x="26" y="70" width="84" height="8" rx="4" fill="var(--chart-empty)"/>' +
            '<circle cx="164" cy="54" r="20" fill="var(--primary-soft)"/>' +
            '<path d="M164 42v24M157 48h10a4 4 0 0 1 0 8h-6a4 4 0 0 0 0 8h10" stroke="var(--primary)" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
          "</svg>" +
        "</div>" +
        '<h2 style="margin:0 0 6px;font-size:21px;letter-spacing:-0.02em;">Know where every dollar goes.</h2>' +
        '<p style="margin:0 0 14px;font-size:13px;color:var(--text-secondary);">Log expenses in seconds, track monthly category limits, and review calm spending trends — all locally on your device.</p>' +
        '<div class="card">' +
          '<div class="field">' +
            '<span class="field-label">Display Currency</span>' +
            '<div class="segmented" style="grid-template-columns:repeat(3,1fr);">' + currencyBtns + "</div>" +
          "</div>" +
          '<div class="field" style="margin-bottom:4px;">' +
            '<label for="' + (interactive ? "onboard-budget" : "onboard-budget-prev") + '">Monthly Budget Goal</label>' +
            '<input id="' + (interactive ? "onboard-budget" : "onboard-budget-prev") + '" class="text-input tabular" type="number" min="100" step="50" value="' + escapeHtml(state.budgets.monthly) + '" ' +
            (interactive ? 'data-action="set-monthly-budget"' : "disabled") + ">" +
          "</div>" +
        "</div>" +
        '<div class="alert-banner warning" style="margin-bottom:14px;">' +
          I.icon("shield", 16) +
          '<div><strong>Simulated Prototype</strong>Pre-loaded records are synthetic placeholders. No bank account is connected and data stays in localStorage.</div>' +
        "</div>" +
        '<button type="button" class="primary-btn" ' + (interactive ? 'data-action="go-screen" data-screen="dashboard"' : "disabled") + ">" +
          "<span>Open Dashboard</span>" +
        "</button>" +
      "</div>"
    );
  }

  function renderDashboardScreen(interactive) {
    const monthTx = D.filterByMonth(state.transactions, state.selectedMonth);
    const spent = D.sumAmounts(monthTx);
    const budgetStatus = D.computeBudgetStatus(spent, state.budgets.monthly);
    const days = D.computeDaysStats(state.selectedMonth);
    const dailyAvg = days.elapsed > 0 ? spent / days.elapsed : 0;
    const catTotals = D.groupTotalsByCategory(monthTx);
    const topCatEntry = Object.entries(catTotals).sort((a, b) => b[1] - a[1])[0];
    const topCat = topCatEntry && topCatEntry[1] > 0 ? D.getCategory(topCatEntry[0]).short : "None";
    const overCats = D.CATEGORIES.filter((c) => D.computeBudgetStatus(catTotals[c.id], state.budgets.categories[c.id]).level === "danger");
    const last7 = D.computeLast7DaysSeries(state.transactions, state.selectedMonth === "2026-12" ? D.SIMULATED_TODAY : state.selectedMonth + "-27");
    const recent = monthTx.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);

    let alertHtml = "";
    if (budgetStatus.level === "danger") {
      alertHtml =
        '<div class="alert-banner danger">' +
          I.icon("alert", 16) +
          '<div><strong>Over monthly budget by ' + escapeHtml(fmt(Math.abs(budgetStatus.remaining))) + "</strong>" +
          "Review category caps or adjust your target in Budgets.</div>" +
        "</div>";
    } else if (overCats.length > 0) {
      alertHtml =
        '<div class="alert-banner warning">' +
          I.icon("alert", 16) +
          '<div><strong>' + escapeHtml(overCats.map((c) => c.short).join(", ")) + " reached cap</strong>" +
          "Overall spending is still " + escapeHtml(budgetStatus.label.toLowerCase()) + ".</div>" +
        "</div>";
    }

    return (
      '<div class="app-topbar">' +
        "<div>" +
          '<h2 class="app-title">Hi, Sam</h2>' +
          '<p class="app-subtitle">Simulated · ' + escapeHtml(state.selectedMonth === "2026-12" ? "Dec 27, 2026" : D.MONTHS.find((m) => m.id === state.selectedMonth).label) + "</p>" +
        "</div>" +
        '<div style="display:flex;align-items:center;gap:6px;">' +
          renderMonthSelect(interactive) +
          '<button type="button" class="round-icon-btn" aria-label="Budget alerts" ' +
            (interactive ? 'data-action="go-screen" data-screen="budgets"' : "disabled") + ">" +
            I.icon("bell", 16) +
            (budgetStatus.level !== "ok" || overCats.length > 0 ? '<span class="alert-dot" aria-hidden="true"></span>' : "") +
          "</button>" +
        "</div>" +
      "</div>" +

      '<div class="hero-card' + (budgetStatus.level === "danger" ? " over-budget" : "") + '">' +
        '<div class="hero-top-row">' +
          "<span>" + (budgetStatus.remaining >= 0 ? "Remaining this month" : "Over monthly budget") + "</span>" +
          '<span style="font-weight:700;">' + escapeHtml(budgetStatus.label) + "</span>" +
        "</div>" +
        '<div class="hero-amount tabular">' + escapeHtml(fmt(budgetStatus.remaining)) + "</div>" +
        '<div class="hero-meta-row tabular">' +
          "<span>Spent " + escapeHtml(fmt(spent)) + "</span>" +
          "<span>Cap " + escapeHtml(fmt(budgetStatus.limit)) + " (" + budgetStatus.percent.toFixed(0) + "%)</span>" +
        "</div>" +
        '<div class="progress-track" role="progressbar" aria-valuenow="' + Math.min(100, Math.round(budgetStatus.percent)) + '" aria-valuemin="0" aria-valuemax="100" aria-label="Monthly budget used">' +
          '<div class="progress-fill" style="width:' + Math.min(100, budgetStatus.percent).toFixed(1) + '%;"></div>' +
        "</div>" +
      "</div>" +

      alertHtml +

      '<div class="stats-grid">' +
        '<div class="stat-tile"><div class="stat-label">Daily Avg</div><div class="stat-value tabular">' + escapeHtml(fmt(dailyAvg, { compact: true })) + "</div></div>" +
        '<div class="stat-tile"><div class="stat-label">Top Category</div><div class="stat-value">' + escapeHtml(topCat) + "</div></div>" +
        '<div class="stat-tile"><div class="stat-label">Days Left</div><div class="stat-value tabular">' + days.remaining + "d</div></div>" +
      "</div>" +

      '<div class="card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<h3 style="margin:0;font-size:13.5px;">7-Day Activity</h3>' +
          '<span style="font-size:11px;color:var(--text-muted);">Peak highlighted</span>' +
        "</div>" +
        C.renderMiniBarChart(last7, D.formatMoney, state.currency) +
      "</div>" +

      '<div class="section-header">' +
        "<h3>Recent Transactions</h3>" +
        '<button type="button" class="link-btn" ' + (interactive ? 'data-action="go-screen" data-screen="transactions"' : "disabled") + ">See all</button>" +
      "</div>" +
      '<div class="tx-list">' +
        (recent.length > 0
          ? recent.map((tx) => renderTransactionRow(tx, interactive)).join("")
          : '<div class="empty-state"><h4>No expenses logged</h4><p>Tap + to add your first entry.</p></div>') +
      "</div>"
    );
  }

  function getFilteredTransactions() {
    const monthTx = D.filterByMonth(state.transactions, state.selectedMonth);
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = monthTx.filter((tx) => {
      const catOk = state.filterCategory === "all" || tx.category === state.filterCategory;
      if (!catOk) return false;
      if (!q) return true;
      const catName = D.getCategory(tx.category).name.toLowerCase();
      return (
        tx.title.toLowerCase().includes(q) ||
        (tx.note || "").toLowerCase().includes(q) ||
        tx.method.toLowerCase().includes(q) ||
        catName.includes(q)
      );
    });
    if (state.sortBy === "highest") {
      filtered.sort((a, b) => b.amount - a.amount);
    } else if (state.sortBy === "lowest") {
      filtered.sort((a, b) => a.amount - b.amount);
    } else {
      filtered.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    }
    return filtered;
  }

  function renderTransactionsScreen(interactive) {
    const list = getFilteredTransactions();
    const filteredTotal = D.sumAmounts(list);

    const chips = [{ id: "all", short: "All" }].concat(D.CATEGORIES).map(
      (c) =>
        '<button type="button" class="chip' + (state.filterCategory === c.id ? " active" : "") + '" ' +
        (interactive ? 'data-action="filter-cat" data-cat="' + c.id + '"' : "disabled") + ">" +
        escapeHtml(c.short) + "</button>"
    ).join("");

    let bodyHtml = "";
    if (list.length === 0) {
      bodyHtml =
        '<div class="empty-state">' +
          '<div class="empty-icon">' + I.icon("search", 22) + "</div>" +
          "<h4>No matching expenses</h4>" +
          '<p>No entries matched "' + escapeHtml(state.searchQuery || state.filterCategory) + '" in this month.</p>' +
          '<button type="button" class="secondary-btn" ' + (interactive ? 'data-action="clear-filters"' : "disabled") + ">Clear filters</button>" +
        "</div>";
    } else if (state.sortBy === "newest") {
      const grouped = {};
      list.forEach((tx) => {
        if (!grouped[tx.date]) grouped[tx.date] = [];
        grouped[tx.date].push(tx);
      });
      bodyHtml = Object.keys(grouped).sort((a, b) => b.localeCompare(a)).map((date) =>
        '<div class="tx-group-label">' + escapeHtml(formatDateHeading(date)) + "</div>" +
        '<div class="tx-list">' + grouped[date].map((tx) => renderTransactionRow(tx, interactive)).join("") + "</div>"
      ).join("");
    } else {
      bodyHtml = '<div class="tx-list">' + list.map((tx) => renderTransactionRow(tx, interactive)).join("") + "</div>";
    }

    return (
      '<div class="app-topbar">' +
        "<div>" +
          '<h2 class="app-title">Transactions</h2>' +
          '<p class="app-subtitle">' + list.length + " item" + (list.length === 1 ? "" : "s") + " shown</p>" +
        "</div>" +
        '<div style="display:flex;align-items:center;gap:6px;">' +
          renderMonthSelect(interactive) +
          '<button type="button" class="round-icon-btn" title="Export CSV" aria-label="Export CSV" ' +
            (interactive ? 'data-action="export-csv"' : "disabled") + ">" +
            I.icon("download", 16) +
          "</button>" +
        "</div>" +
      "</div>" +

      '<div class="search-box">' +
        I.icon("search", 16) +
        '<input type="search" placeholder="Search merchant, note, or method..." aria-label="Search transactions" ' +
          'value="' + escapeHtml(state.searchQuery) + '" ' +
          (interactive ? 'data-action="search-input" id="tx-search-input"' : "disabled") + ">" +
        (state.searchQuery && interactive
          ? '<button type="button" aria-label="Clear search" data-action="clear-search" style="color:var(--text-muted);">' + I.icon("close", 15) + "</button>"
          : "") +
      "</div>" +

      '<div class="chip-row" role="group" aria-label="Filter by category">' + chips + "</div>" +

      '<div class="ledger-summary-bar">' +
        '<span class="tabular"><strong>Total:</strong> ' + escapeHtml(fmt(filteredTotal)) + "</span>" +
        '<select class="month-select" style="padding:4px 8px;font-size:11.5px;" aria-label="Sort transactions" ' +
          (interactive ? 'data-action="change-sort"' : "disabled") + ">" +
          '<option value="newest"' + (state.sortBy === "newest" ? " selected" : "") + ">Newest first</option>" +
          '<option value="highest"' + (state.sortBy === "highest" ? " selected" : "") + ">Highest amount</option>" +
          '<option value="lowest"' + (state.sortBy === "lowest" ? " selected" : "") + ">Lowest amount</option>" +
        "</select>" +
      "</div>" +

      bodyHtml
    );
  }

  function renderAddEditScreen(interactive) {
    const isEdit = Boolean(state.editingTxId);
    const f = state.formDraft;
    const errs = state.formErrors || {};
    const curSym = (D.CURRENCIES[state.currency] || D.CURRENCIES.USD).symbol;
    const suffix = interactive ? "" : "-prev";

    const catButtons = D.CATEGORIES.map((c) =>
      '<button type="button" class="cat-pick-btn' + (f.category === c.id ? " active" : "") + '" ' +
        (interactive ? 'data-action="form-cat" data-cat="' + c.id + '"' : "disabled") + ">" +
        I.icon(c.id, 18) +
        "<span>" + escapeHtml(c.short) + "</span>" +
      "</button>"
    ).join("");

    const methodBtns = D.PAYMENT_METHODS.map((m) =>
      '<button type="button" class="' + (f.method === m ? "active" : "") + '" ' +
        (interactive ? 'data-action="form-method" data-method="' + m + '"' : "disabled") + ">" + m + "</button>"
    ).join("");

    return (
      '<div class="app-topbar">' +
        '<button type="button" class="round-icon-btn" aria-label="Go back" ' + (interactive ? 'data-action="go-screen" data-screen="transactions"' : "disabled") + ">" +
          I.icon("back", 18) +
        "</button>" +
        '<h2 class="app-title" style="font-size:17px;">' + (isEdit ? "Edit Expense" : "Add Expense") + "</h2>" +
        '<span style="width:34px;"></span>' +
      "</div>" +

      '<form ' + (interactive ? 'id="expense-form"' : "") + ' novalidate>' +
        '<div class="field">' +
          '<label for="form-amount' + suffix + '">Amount</label>' +
          '<div class="amount-input-wrap">' +
            '<span class="amount-prefix">' + escapeHtml(curSym) + "</span>" +
            '<input id="form-amount' + suffix + '" class="tabular" type="number" inputmode="decimal" step="0.01" min="0" placeholder="0.00" value="' + escapeHtml(f.amount) + '" ' +
              (interactive ? 'data-field="amount"' : "disabled") + ">" +
          "</div>" +
          (errs.amount ? '<div class="field-error">' + escapeHtml(errs.amount) + "</div>" : "") +
        "</div>" +

        '<div class="field">' +
          '<label for="form-title' + suffix + '">Merchant / Title</label>' +
          '<input id="form-title' + suffix + '" class="text-input" type="text" maxlength="60" placeholder="e.g., Fresh Market Groceries" value="' + escapeHtml(f.title) + '" ' +
            (interactive ? 'data-field="title"' : "disabled") + ">" +
          (errs.title ? '<div class="field-error">' + escapeHtml(errs.title) + "</div>" : "") +
        "</div>" +

        '<div class="field">' +
          '<span class="field-label">Category</span>' +
          '<div class="cat-picker-grid">' + catButtons + "</div>" +
        "</div>" +

        '<div class="field" style="display:grid;grid-template-columns:1fr;gap:10px;">' +
          "<div>" +
            '<label for="form-date' + suffix + '">Date</label>' +
            '<input id="form-date' + suffix + '" class="text-input" type="date" value="' + escapeHtml(f.date) + '" ' +
              (interactive ? 'data-field="date"' : "disabled") + ">" +
            (errs.date ? '<div class="field-error">' + escapeHtml(errs.date) + "</div>" : "") +
          "</div>" +
        "</div>" +

        '<div class="field">' +
          '<span class="field-label">Payment Method</span>' +
          '<div class="segmented">' + methodBtns + "</div>" +
        "</div>" +

        '<div class="field">' +
          '<label for="form-note' + suffix + '">Note (optional)</label>' +
          '<textarea id="form-note' + suffix + '" class="textarea-input" rows="2" placeholder="Add a short memo..." ' +
            (interactive ? 'data-field="note"' : "disabled") + ">" + escapeHtml(f.note) + "</textarea>" +
        "</div>" +

        '<div class="toggle-row" style="margin-bottom:10px;">' +
          "<div>" +
            '<div class="setting-title">Mark as recurring</div>' +
            '<div class="setting-desc">Visual tag for monthly bills (simulated)</div>' +
          "</div>" +
          '<button type="button" class="toggle-switch" role="switch" aria-checked="' + (f.recurring ? "true" : "false") + '" aria-label="Mark as recurring" ' +
            (interactive ? 'data-action="form-toggle-recurring"' : "disabled") + "></button>" +
        "</div>" +

        '<button type="submit" class="primary-btn" ' + (interactive ? "" : "disabled") + ">" +
          I.icon("check", 17) +
          "<span>" + (isEdit ? "Save Changes" : "Add Expense") + "</span>" +
        "</button>" +

        (isEdit
          ? (state.confirmDelete && interactive
              ? '<div class="inline-confirm">' +
                  "<strong>Delete this expense?</strong> This removes it from the simulated ledger." +
                  '<div class="inline-confirm-actions">' +
                    '<button type="button" class="danger-btn" data-action="confirm-delete">Yes, Delete</button>' +
                    '<button type="button" class="secondary-btn" data-action="cancel-delete">Cancel</button>' +
                  "</div>" +
                "</div>"
              : '<button type="button" class="danger-btn" style="margin-top:8px;" ' +
                  (interactive ? 'data-action="ask-delete"' : "disabled") + ">" +
                  I.icon("trash", 15) + "<span>Delete Expense</span></button>")
          : "") +
      "</form>"
    );
  }

  function renderBudgetsScreen(interactive) {
    const monthTx = D.filterByMonth(state.transactions, state.selectedMonth);
    const totalSpent = D.sumAmounts(monthTx);
    const catTotals = D.groupTotalsByCategory(monthTx);
    const overall = D.computeBudgetStatus(totalSpent, state.budgets.monthly);
    const allocatedSum = D.CATEGORIES.reduce((acc, c) => acc + (Number(state.budgets.categories[c.id]) || 0), 0);
    const overAllocated = allocatedSum > state.budgets.monthly;

    const catCards = D.CATEGORIES.map((c) => {
      const st = D.computeBudgetStatus(catTotals[c.id], state.budgets.categories[c.id]);
      return (
        '<div class="card">' +
          '<div class="budget-row-top">' +
            '<div class="budget-cat-info">' +
              '<span class="cat-avatar" style="width:32px;height:32px;border-radius:10px;' + catAvatarStyle(c.id) + '">' + I.icon(c.id, 16) + "</span>" +
              "<div>" +
                '<div style="font-size:13px;font-weight:700;">' + escapeHtml(c.name) + "</div>" +
                '<div class="tabular" style="font-size:11.5px;color:var(--text-muted);">' + escapeHtml(fmt(st.spent)) + " of " + escapeHtml(fmt(st.limit)) + "</div>" +
              "</div>" +
            "</div>" +
            '<span class="status-badge ' + st.level + '">' + escapeHtml(st.label) + "</span>" +
          "</div>" +
          '<div class="progress-track">' +
            '<div class="progress-fill ' + st.level + '" style="width:' + Math.min(100, st.percent).toFixed(1) + '%;"></div>' +
          "</div>" +
          '<div class="budget-controls">' +
            '<input type="range" min="20" max="1500" step="10" value="' + Math.round(st.limit) + '" aria-label="' + escapeHtml(c.name) + ' budget limit slider" ' +
              (interactive ? 'data-action="cat-budget-input" data-cat="' + c.id + '"' : "disabled") + ">" +
            '<input type="number" class="budget-limit-input tabular" min="0" step="10" value="' + Math.round(st.limit) + '" aria-label="' + escapeHtml(c.name) + ' budget limit" ' +
              (interactive ? 'data-action="cat-budget-input" data-cat="' + c.id + '"' : "disabled") + ">" +
          "</div>" +
        "</div>"
      );
    }).join("");

    return (
      '<div class="app-topbar">' +
        "<div>" +
          '<h2 class="app-title">Budgets</h2>' +
          '<p class="app-subtitle">Adjust caps to test live alerts</p>' +
        "</div>" +
        renderMonthSelect(interactive) +
      "</div>" +

      '<div class="card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
          '<span style="font-size:12px;font-weight:700;color:var(--text-secondary);">Monthly Total Cap</span>' +
          '<span class="status-badge ' + overall.level + '">' + overall.percent.toFixed(0) + "% used</span>" +
        "</div>" +
        '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">' +
          '<div class="tabular" style="font-size:24px;font-weight:800;flex:1;">' + escapeHtml(fmt(overall.limit)) + "</div>" +
          '<input type="number" class="budget-limit-input tabular" style="width:94px;font-size:13px;" min="100" step="50" value="' + Math.round(state.budgets.monthly) + '" aria-label="Monthly total budget cap" ' +
            (interactive ? 'data-action="set-monthly-budget"' : "disabled") + ">" +
        "</div>" +
        '<div class="progress-track" style="margin-bottom:8px;">' +
          '<div class="progress-fill ' + overall.level + '" style="width:' + Math.min(100, overall.percent).toFixed(1) + '%;"></div>' +
        "</div>" +
        '<div class="tabular" style="font-size:11.5px;color:' + (overAllocated ? "var(--warning-ink)" : "var(--text-muted)") + ';font-weight:' + (overAllocated ? "700" : "500") + ';">' +
          "Allocated across categories: " + escapeHtml(fmt(allocatedSum)) +
          (overAllocated ? " (exceeds monthly cap)" : " (" + escapeHtml(fmt(state.budgets.monthly - allocatedSum)) + " buffer)") +
        "</div>" +
      "</div>" +

      catCards
    );
  }

  function renderInsightsScreen(interactive) {
    const scopeTx = state.insightsRange === "3months"
      ? state.transactions
      : D.filterByMonth(state.transactions, state.selectedMonth);
    const total = D.sumAmounts(scopeTx);
    const catTotals = D.groupTotalsByCategory(scopeTx);

    const segments = D.CATEGORIES.map((c) => ({
      id: c.id,
      name: c.name,
      short: c.short,
      color: c.color,
      value: catTotals[c.id] || 0
    })).sort((a, b) => b.value - a.value);

    const monthlySeries = D.MONTHS.map((m) => ({
      id: m.id,
      label: m.label.slice(0, 3),
      total: D.sumAmounts(D.filterByMonth(state.transactions, m.id)),
      active: m.id === state.selectedMonth
    }));

    const topSeg = segments[0];
    const topShare = total > 0 && topSeg ? ((topSeg.value / total) * 100).toFixed(1) : "0";
    const decTotal = monthlySeries[2].total;
    const novTotal = monthlySeries[1].total;
    const diff = decTotal - novTotal;
    const largestTx = scopeTx.slice().sort((a, b) => b.amount - a.amount)[0];

    const legendRows = segments.filter((s) => s.value > 0).map((s) => {
      const share = total > 0 ? ((s.value / total) * 100).toFixed(0) : "0";
      const active = state.selectedDonutCat === s.id;
      return (
        '<button type="button" class="legend-row' + (active ? " active" : "") + '" ' +
          (interactive ? 'data-action="toggle-donut-cat" data-cat="' + s.id + '"' : "disabled") + ">" +
          '<span class="legend-left"><span class="legend-dot" style="background:' + s.color + ';"></span><span>' + escapeHtml(s.name) + "</span></span>" +
          '<span class="tabular"><strong>' + escapeHtml(fmt(s.value)) + '</strong> <span style="color:var(--text-muted);font-size:11px;">' + share + "%</span></span>" +
        "</button>"
      );
    }).join("");

    const activeSeg = state.selectedDonutCat ? segments.find((s) => s.id === state.selectedDonutCat) : null;

    return (
      '<div class="app-topbar">' +
        "<div>" +
          '<h2 class="app-title">Insights</h2>' +
          '<p class="app-subtitle">Trends &amp; category mix</p>' +
        "</div>" +
        '<div class="segmented" style="grid-template-columns:1fr 1fr;width:146px;">' +
          '<button type="button" class="' + (state.insightsRange === "month" ? "active" : "") + '" ' +
            (interactive ? 'data-action="set-range" data-range="month"' : "disabled") + ">Month</button>" +
          '<button type="button" class="' + (state.insightsRange === "3months" ? "active" : "") + '" ' +
            (interactive ? 'data-action="set-range" data-range="3months"' : "disabled") + ">3 Mo</button>" +
        "</div>" +
      "</div>" +

      '<div class="card">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<h3 style="margin:0;font-size:13.5px;">Category Breakdown</h3>' +
          '<span style="font-size:11px;color:var(--text-muted);">Tap to focus</span>' +
        "</div>" +
        '<div class="donut-wrap">' +
          C.renderDonutChart(
            segments,
            activeSeg ? activeSeg.short : state.insightsRange === "3months" ? "3-Mo Total" : D.MONTHS.find((m) => m.id === state.selectedMonth).label,
            fmt(activeSeg ? activeSeg.value : total, { compact: true }),
            state.selectedDonutCat
          ) +
        "</div>" +
        '<div class="legend-list">' + (legendRows || '<div style="font-size:12px;color:var(--text-muted);text-align:center;">No transactions in range.</div>') + "</div>" +
      "</div>" +

      '<div class="card">' +
        '<h3 style="margin:0 0 6px;font-size:13.5px;">3-Month Comparison</h3>' +
        C.renderMonthlyComparisonChart(monthlySeries, state.budgets.monthly, D.formatMoney, state.currency) +
      "</div>" +

      '<div class="card">' +
        '<h3 style="margin:0 0 8px;font-size:13.5px;">Key Takeaways</h3>' +
        '<div class="takeaway-list">' +
          '<div class="takeaway-item">' + I.icon("target", 15) + "<span><strong>" + escapeHtml(topSeg && topSeg.value > 0 ? topSeg.name : "N/A") + "</strong> leads at <strong>" + topShare + "%</strong> of spending.</span></div>" +
          '<div class="takeaway-item">' + I.icon("chart", 15) + "<span>Dec vs. Nov delta: <strong>" + escapeHtml(fmt(diff, { plus: true })) + "</strong> (" + (diff <= 0 ? "lower" : "higher") + " than November).</span></div>" +
          (largestTx ? '<div class="takeaway-item">' + I.icon("wallet", 15) + "<span>Largest single entry: <strong>" + escapeHtml(largestTx.title) + "</strong> (" + escapeHtml(fmt(largestTx.amount)) + ").</span></div>" : "") +
        "</div>" +
      "</div>"
    );
  }

  function renderSettingsScreen(interactive) {
    const storageBytes = (() => {
      try { return (localStorage.getItem(STORAGE_KEY) || "").length; } catch (_e) { return 0; }
    })();

    return (
      '<div class="app-topbar">' +
        "<div>" +
          '<h2 class="app-title">Settings</h2>' +
          '<p class="app-subtitle">Preferences &amp; demo controls</p>' +
        "</div>" +
      "</div>" +

      '<div class="card" style="display:flex;align-items:center;gap:12px;">' +
        '<div class="brand-mark" style="border-radius:50%;width:42px;height:42px;font-weight:800;font-size:14px;">SR</div>' +
        '<div style="flex:1;min-width:0;">' +
          '<div style="font-size:14px;font-weight:700;">Sam Rivera</div>' +
          '<div style="font-size:11.5px;color:var(--text-muted);">Simulated persona · Local browser session</div>' +
        "</div>" +
        '<span class="sim-pill">Demo</span>' +
      "</div>" +

      '<div class="card">' +
        '<h3 style="margin:0 0 6px;font-size:13px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.04em;">Display</h3>' +
        '<div class="setting-row">' +
          '<div><div class="setting-title">Currency Symbol</div><div class="setting-desc">Display-only format switch</div></div>' +
          '<select class="month-select" aria-label="Currency symbol" ' + (interactive ? 'data-action="currency-select"' : "disabled") + ">" +
            Object.values(D.CURRENCIES).map((c) => '<option value="' + c.code + '"' + (state.currency === c.code ? " selected" : "") + ">" + c.code + " (" + c.symbol + ")</option>").join("") +
          "</select>" +
        "</div>" +
        '<div class="setting-row">' +
          '<div><div class="setting-title">Dark Theme</div><div class="setting-desc">Verified AA contrast palette</div></div>' +
          '<button type="button" class="toggle-switch" role="switch" aria-checked="' + (state.theme === "dark" ? "true" : "false") + '" aria-label="Toggle dark theme" ' +
            (interactive ? 'data-action="toggle-theme"' : "disabled") + "></button>" +
        "</div>" +
        '<div class="setting-row">' +
          '<div><div class="setting-title">Compact Density</div><div class="setting-desc">Tighter card and row spacing</div></div>' +
          '<button type="button" class="toggle-switch" role="switch" aria-checked="' + (state.compact ? "true" : "false") + '" aria-label="Toggle compact density" ' +
            (interactive ? 'data-action="toggle-compact"' : "disabled") + "></button>" +
        "</div>" +
      "</div>" +

      '<div class="card">' +
        '<h3 style="margin:0 0 6px;font-size:13px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.04em;">Data &amp; Testing</h3>' +
        '<div style="font-size:12px;color:var(--text-secondary);margin-bottom:10px;">' +
          "<strong>" + state.transactions.length + "</strong> simulated entries · ~" + Math.max(1, Math.round(storageBytes / 1024)) + " KB stored locally" +
        "</div>" +
        '<div style="display:flex;flex-direction:column;gap:8px;">' +
          '<button type="button" class="secondary-btn" style="width:100%;" ' + (interactive ? 'data-action="export-csv"' : "disabled") + ">" +
            I.icon("download", 15) + "<span>Export Ledger to CSV</span></button>" +
          '<button type="button" class="secondary-btn" style="width:100%;" ' + (interactive ? 'data-action="load-overbudget"' : "disabled") + ">" +
            I.icon("alert", 15) + "<span>Load Over-Budget State</span></button>" +
          '<button type="button" class="danger-btn" ' + (interactive ? 'data-action="reset-data"' : "disabled") + ">" +
            I.icon("reset", 15) + "<span>Reset Simulated Data</span></button>" +
        "</div>" +
      "</div>"
    );
  }

  function renderScreenById(screenId, interactive) {
    switch (screenId) {
      case "onboarding": return renderOnboardingScreen(interactive);
      case "dashboard": return renderDashboardScreen(interactive);
      case "transactions": return renderTransactionsScreen(interactive);
      case "add": return renderAddEditScreen(interactive);
      case "budgets": return renderBudgetsScreen(interactive);
      case "insights": return renderInsightsScreen(interactive);
      case "settings": return renderSettingsScreen(interactive);
      default: return renderDashboardScreen(interactive);
    }
  }

  function renderTabBar(targetScreen, interactive) {
    const tabs = [
      { id: "dashboard", icon: "home", label: "Home" },
      { id: "transactions", icon: "list", label: "Ledger" },
      { id: "add", icon: "plus", label: "Add", fab: true },
      { id: "budgets", icon: "target", label: "Budgets" },
      { id: "insights", icon: "chart", label: "Insights" }
    ];
    return tabs.map((t) => {
      if (t.fab) {
        return (
          '<button type="button" class="tab-btn add-fab" aria-label="Add expense" ' +
            (interactive ? 'data-action="open-add"' : "disabled") + ">" +
            '<span class="fab-circle">' + I.icon("plus", 22) + "</span>" +
          "</button>"
        );
      }
      const isActive = targetScreen === t.id;
      return (
        '<button type="button" class="tab-btn' + (isActive ? " active" : "") + '" ' +
          (isActive ? 'aria-current="page" ' : "") +
          (interactive ? 'data-action="go-screen" data-screen="' + t.id + '"' : "disabled") + ">" +
          I.icon(t.icon, 20) +
          "<span>" + t.label + "</span>" +
        "</button>"
      );
    }).join("");
  }

  // ============================
  // Studio Views
  // ============================

  function renderStudioChrome() {
    document.documentElement.setAttribute("data-theme", state.theme);
    const brandMark = document.getElementById("studio-brand-mark");
    if (brandMark) brandMark.innerHTML = I.icon("wallet", 18);

    const themeBtn = document.getElementById("theme-toggle-btn");
    if (themeBtn) themeBtn.innerHTML = I.icon(state.theme === "dark" ? "sun" : "moon", 18);

    document.querySelectorAll("[data-icon]").forEach((el) => {
      el.innerHTML = I.icon(el.getAttribute("data-icon"), 15);
    });

    document.querySelectorAll("[data-studio-view]").forEach((btn) => {
      const isActive = btn.getAttribute("data-studio-view") === state.studioView;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", isActive ? "true" : "false");
    });

    document.querySelectorAll(".view-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === "view-" + state.studioView);
    });
  }

  function renderPrototypeView() {
    const jumpList = document.getElementById("screen-jump-list");
    if (jumpList) {
      jumpList.innerHTML = SCREEN_META.map(
        (s) =>
          '<button type="button" class="screen-jump-btn' + (state.activeScreen === s.id ? " active" : "") + '" data-action="go-screen" data-screen="' + s.id + '">' +
            '<span class="screen-code">' + s.code + "</span>" +
            "<span>" + escapeHtml(s.name) + "</span>" +
          "</button>"
      ).join("");
    }

    const phone = document.getElementById("interactive-phone");
    if (phone) phone.classList.toggle("compact", state.compact);

    const body = document.getElementById("phone-screen-body");
    if (body) body.innerHTML = renderScreenById(state.activeScreen, true);

    const tabbar = document.getElementById("app-tabbar");
    if (tabbar) {
      const hideTabs = state.activeScreen === "onboarding" || state.activeScreen === "add";
      tabbar.style.display = hideTabs ? "none" : "grid";
      tabbar.innerHTML = renderTabBar(state.activeScreen, true);
    }

    const inspector = document.getElementById("screen-inspector");
    const meta = SCREEN_META.find((s) => s.id === state.activeScreen) || SCREEN_META[1];
    if (inspector) {
      inspector.innerHTML =
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">' +
          '<span class="screen-code">' + meta.code + "</span>" +
          '<strong style="font-size:15px;">' + escapeHtml(meta.name) + "</strong>" +
        "</div>" +
        '<p class="inspector-note">' + escapeHtml(meta.summary) + "</p>" +
        '<div style="font-size:11.5px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:6px;">Key Decisions</div>' +
        '<ul class="inspector-list">' +
          meta.decisions.map((d) => "<li>" + escapeHtml(d) + "</li>").join("") +
        "</ul>" +
        (state.activeScreen !== "settings"
          ? '<button type="button" class="ghost-action-btn" style="margin-top:16px;" data-action="go-screen" data-screen="settings">' + I.icon("settings", 14) + "<span>Open S7 Settings</span></button>"
          : "");
    }
  }

  function renderBoardView() {
    const grid = document.getElementById("board-grid");
    if (!grid) return;
    grid.innerHTML = SCREEN_META.map((s) => {
      const hideTabs = s.id === "onboarding" || s.id === "add";
      return (
        '<article class="artboard">' +
          '<div class="artboard-meta">' +
            '<div class="artboard-title"><span class="screen-code">' + s.code + "</span><span>" + escapeHtml(s.name) + "</span></div>" +
            '<button type="button" class="link-btn" data-action="open-from-board" data-screen="' + s.id + '">Interact →</button>' +
          "</div>" +
          '<div class="phone-frame mini' + (state.compact ? " compact" : "") + '" aria-label="' + escapeHtml(s.code + " " + s.name) + ' preview">' +
            '<div class="phone-statusbar" aria-hidden="true"><span>9:41</span><span class="phone-notch"></span><span class="phone-status-right"><span>5G</span></span></div>' +
            '<div class="phone-screen-body">' + renderScreenById(s.id, false) + "</div>" +
            (hideTabs ? "" : '<div class="app-tabbar">' + renderTabBar(s.id, false) + "</div>") +
          "</div>" +
          '<p class="artboard-note">' + escapeHtml(s.summary) + "</p>" +
        "</article>"
      );
    }).join("");
  }

  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function contrastRatio(hexA, hexB) {
    const lum = (hex) => {
      const [r, g, b] = hexToRgb(hex).map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const l1 = lum(hexA);
    const l2 = lum(hexB);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function renderDesignSystemView() {
    const container = document.getElementById("design-system-content");
    if (!container) return;

    const swatches = [
      { name: "Primary Teal", hex: "#0F766E", fg: "#FFFFFF", on: "#FFFFFF" },
      { name: "Primary Soft", hex: "#CCFBF1", fg: "#115E59", on: "#115E59" },
      { name: "Surface Card", hex: "#FFFFFF", fg: "#0F172A", on: "#0F172A" },
      { name: "App Canvas", hex: "#F8FAFC", fg: "#334155", on: "#334155" },
      { name: "Success Green", hex: "#15803D", fg: "#FFFFFF", on: "#FFFFFF" },
      { name: "Warning Amber", hex: "#B45309", fg: "#FFFFFF", on: "#FFFFFF" },
      { name: "Danger Red", hex: "#B91C1C", fg: "#FFFFFF", on: "#FFFFFF" },
      { name: "Ink Muted", hex: "#526071", fg: "#FFFFFF", on: "#FFFFFF" }
    ];

    container.innerHTML =
      '<div class="doc-card" style="margin-bottom:18px;">' +
        "<h3>Color Tokens &amp; Verified Contrast (Light Theme)</h3>" +
        '<div class="swatch-grid">' +
          swatches.map((sw) => {
            const cr = contrastRatio(sw.hex, sw.fg).toFixed(2);
            return (
              '<div class="swatch">' +
                '<div class="swatch-color" style="background:' + sw.hex + ";color:" + sw.fg + ';">Aa · ' + cr + ':1</div>' +
                '<div class="swatch-info"><div class="swatch-name">' + escapeHtml(sw.name) + '</div><div class="swatch-hex">' + sw.hex + " (on " + sw.on + ")</div></div>" +
              "</div>"
            );
          }).join("") +
        "</div>" +
      "</div>" +

      '<div class="doc-grid">' +
        '<div class="doc-card">' +
          "<h3>Typography Scale (System Stack)</h3>" +
          '<div class="type-sample"><span class="tabular" style="font-size:32px;font-weight:800;">$1,240.00</span><span class="type-spec">Hero · 32/800</span></div>' +
          '<div class="type-sample"><span style="font-size:20px;font-weight:700;">Transactions</span><span class="type-spec">Title · 20/700</span></div>' +
          '<div class="type-sample"><span style="font-size:14px;font-weight:700;">Recent Activity</span><span class="type-spec">Section · 14/700</span></div>' +
          '<div class="type-sample"><span style="font-size:13.5px;">Fresh Market Groceries</span><span class="type-spec">Body · 13.5/400–600</span></div>' +
          '<div class="type-sample"><span style="font-size:11.5px;color:var(--text-muted);">Dec 27, 2026 · Debit</span><span class="type-spec">Meta · 11.5/600</span></div>' +
        "</div>" +

        '<div class="doc-card">' +
          "<h3>Spacing, Radii &amp; Status Badges</h3>" +
          '<table class="doc-table">' +
            "<thead><tr><th>Token</th><th>Value</th><th>Usage</th></tr></thead>" +
            "<tbody>" +
              "<tr><td><code>--space-2 / 3 / 4</code></td><td>8 / 12 / 16px</td><td>Row gaps, card padding, page gutters</td></tr>" +
              "<tr><td><code>--radius-sm / md / lg</code></td><td>10 / 14 / 20px</td><td>Inputs, cards, hero &amp; sheets</td></tr>" +
              '<tr><td>Status Pills</td><td colspan="2" style="display:flex;gap:6px;flex-wrap:wrap;"><span class="status-badge ok">On track</span><span class="status-badge warning">Near limit</span><span class="status-badge danger">Over budget</span></td></tr>' +
            "</tbody>" +
          "</table>" +
        "</div>" +
      "</div>" +

      '<div class="doc-card">' +
        "<h3>Original Inline SVG Icon Set (" + I.names.length + " icons)</h3>" +
        '<p style="font-size:12.5px;color:var(--text-muted);margin:0 0 12px;">All icons are hand-authored 24×24 stroke-based inline SVGs. No external icon fonts or third-party assets are loaded.</p>' +
        '<div class="icon-showcase">' +
          I.names.map((n) => '<div class="icon-cell">' + I.icon(n, 20) + "<span>" + n + "</span></div>").join("") +
        "</div>" +
      "</div>";
  }

  function renderDecisionsView() {
    const container = document.getElementById("decisions-content");
    if (!container) return;
    container.innerHTML =
      '<div class="doc-grid">' +
        '<div class="doc-card">' +
          "<h3>Core Assumptions</h3>" +
          '<ul class="inspector-list">' +
            "<li><strong>Platform:</strong> No device spec was supplied, so we designed mobile-first (390×820 px) wrapped in a responsive desktop studio shell.</li>" +
            "<li><strong>User persona:</strong> Single individual user (<em>Sam Rivera</em>, simulated) tracking personal monthly cash outflows.</li>" +
            "<li><strong>Time anchor:</strong> Simulated current date is fixed at <code>2026-12-27</code> for reproducible metrics.</li>" +
            "<li><strong>Currency:</strong> USD ($) default; switching to INR/EUR changes the display symbol only (no live FX rates).</li>" +
            "<li><strong>Scope:</strong> Expenses only (no income ledger, split bills, bank sync, or tax reporting).</li>" +
          "</ul>" +
        "</div>" +
        '<div class="doc-card">' +
          "<h3>Key Limitations</h3>" +
          '<ul class="inspector-list">' +
            "<li>No backend database, multi-device sync, or user authentication.</li>" +
            "<li>Recurring toggle is a visual metadata tag; future auto-generation is out of scope.</li>" +
            "<li>Currency toggle does not perform exchange-rate conversion.</li>" +
            "<li>Receipt image capture / OCR is intentionally omitted (no external assets/services).</li>" +
            "<li>Static <code>localStorage</code> persistence resets if browser site data is cleared.</li>" +
          "</ul>" +
        "</div>" +
      "</div>" +

      '<div class="doc-card" style="margin-bottom:18px;">' +
        "<h3>Input &amp; Asset Licensing Log</h3>" +
        '<table class="doc-table">' +
          "<thead><tr><th>Asset / Input</th><th>Source</th><th>License / Provenance</th></tr></thead>" +
          "<tbody>" +
            "<tr><td>Transactions &amp; Budgets</td><td>Authored synthetically in <code>js/data.js</code></td><td>Original simulated data (zero real PII/banking records)</td></tr>" +
            "<tr><td>UI Icons (" + I.names.length + " SVGs)</td><td>Authored inline in <code>js/icons.js</code></td><td>Original work created for this project</td></tr>" +
            "<tr><td>Charts (Bar, Donut, 3-Mo)</td><td>Authored inline SVG in <code>js/charts.js</code></td><td>Original work, zero chart libraries</td></tr>" +
            "<tr><td>Typography</td><td>OS system UI font stack</td><td>Built-in platform fonts, zero webfont downloads</td></tr>" +
            "<tr><td>Photos / External URLs</td><td>None used</td><td>No stock photos, CDNs, or third-party scripts</td></tr>" +
          "</tbody>" +
        "</table>" +
        '<p style="font-size:12px;color:var(--text-muted);margin:12px 0 0;">Full markdown record: <code>docs/DESIGN_DECISIONS.md</code> · Automated checks: <code>tests/validate.mjs</code></p>' +
      "</div>";
  }

  function renderAll() {
    renderStudioChrome();
    if (state.studioView === "prototype") {
      renderPrototypeView();
    } else if (state.studioView === "board") {
      renderBoardView();
    } else if (state.studioView === "system") {
      renderDesignSystemView();
    } else if (state.studioView === "decisions") {
      renderDecisionsView();
    }
  }

  // ============================
  // Actions & Event Handlers
  // ============================

  function openAddForm() {
    state.editingTxId = null;
    state.confirmDelete = false;
    state.formErrors = {};
    state.formDraft = {
      amount: "",
      title: "",
      category: "food",
      date: state.selectedMonth === "2026-12" ? D.SIMULATED_TODAY : state.selectedMonth + "-15",
      method: "Debit",
      note: "",
      recurring: false
    };
    state.activeScreen = "add";
    renderAll();
  }

  function openEditForm(id) {
    const tx = state.transactions.find((t) => t.id === id);
    if (!tx) return;
    state.editingTxId = tx.id;
    state.confirmDelete = false;
    state.formErrors = {};
    state.formDraft = {
      amount: String(tx.amount),
      title: tx.title,
      category: tx.category,
      date: tx.date,
      method: tx.method,
      note: tx.note || "",
      recurring: Boolean(tx.recurring)
    };
    state.activeScreen = "add";
    renderAll();
  }

  function handleSaveForm() {
    const res = D.validateTransactionInput(state.formDraft);
    if (!res.valid) {
      state.formErrors = res.errors;
      renderPrototypeView();
      return;
    }
    const clean = {
      title: state.formDraft.title.trim(),
      amount: Number(Number(state.formDraft.amount).toFixed(2)),
      category: state.formDraft.category,
      date: state.formDraft.date,
      method: state.formDraft.method,
      note: (state.formDraft.note || "").trim(),
      recurring: Boolean(state.formDraft.recurring)
    };
    if (state.editingTxId) {
      state.transactions = state.transactions.map((t) => (t.id === state.editingTxId ? Object.assign({ id: t.id }, clean) : t));
      showToast("Expense updated");
    } else {
      const newId = "tx-" + Date.now().toString(36);
      state.transactions.unshift(Object.assign({ id: newId }, clean));
      if (D.MONTHS.some((m) => m.id === clean.date.slice(0, 7))) {
        state.selectedMonth = clean.date.slice(0, 7);
      }
      showToast("Expense added");
    }
    state.editingTxId = null;
    state.formErrors = {};
    persistState();
    state.activeScreen = "transactions";
    renderAll();
  }

  function exportCsvFile() {
    const csv = D.buildCsv(state.transactions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "clearspend-simulated-expenses.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 500);
    showToast("CSV exported (" + state.transactions.length + " rows)");
  }

  function loadOverBudgetDemo() {
    if (!state.overBudgetLoaded) {
      state.transactions = D.OVER_BUDGET_EXTRAS.concat(state.transactions);
      state.overBudgetLoaded = true;
    }
    state.selectedMonth = "2026-12";
    state.studioView = "prototype";
    state.activeScreen = "dashboard";
    persistState();
    renderAll();
    showToast("Loaded over-budget state");
  }

  function resetDemoData() {
    localStorage.removeItem(STORAGE_KEY);
    const keepView = state.studioView;
    const keepTheme = state.theme;
    state = createDefaultState();
    state.studioView = keepView;
    state.theme = keepTheme;
    persistState();
    renderAll();
    showToast("Reset to default simulated data");
  }

  // Event delegation
  document.addEventListener("click", (e) => {
    const viewBtn = e.target.closest("[data-studio-view]");
    if (viewBtn) {
      state.studioView = viewBtn.getAttribute("data-studio-view");
      renderAll();
      return;
    }

    const donutSeg = e.target.closest(".donut-seg");
    if (donutSeg && donutSeg.closest("#interactive-phone")) {
      const cat = donutSeg.getAttribute("data-cat");
      state.selectedDonutCat = state.selectedDonutCat === cat ? null : cat;
      renderPrototypeView();
      return;
    }

    const actBtn = e.target.closest("[data-action]");
    if (!actBtn) return;
    const action = actBtn.getAttribute("data-action");

    switch (action) {
      case "go-screen":
        state.activeScreen = actBtn.getAttribute("data-screen");
        state.confirmDelete = false;
        renderPrototypeView();
        break;
      case "open-from-board":
        state.activeScreen = actBtn.getAttribute("data-screen");
        state.studioView = "prototype";
        renderAll();
        break;
      case "open-add":
        openAddForm();
        break;
      case "edit-tx":
        openEditForm(actBtn.getAttribute("data-id"));
        break;
      case "filter-cat":
        state.filterCategory = actBtn.getAttribute("data-cat");
        renderPrototypeView();
        break;
      case "clear-search":
        state.searchQuery = "";
        renderPrototypeView();
        break;
      case "clear-filters":
        state.searchQuery = "";
        state.filterCategory = "all";
        renderPrototypeView();
        break;
      case "set-currency":
        state.currency = actBtn.getAttribute("data-currency");
        persistState();
        renderAll();
        break;
      case "form-cat":
        state.formDraft.category = actBtn.getAttribute("data-cat");
        renderPrototypeView();
        break;
      case "form-method":
        state.formDraft.method = actBtn.getAttribute("data-method");
        renderPrototypeView();
        break;
      case "form-toggle-recurring":
        state.formDraft.recurring = !state.formDraft.recurring;
        renderPrototypeView();
        break;
      case "ask-delete":
        state.confirmDelete = true;
        renderPrototypeView();
        break;
      case "cancel-delete":
        state.confirmDelete = false;
        renderPrototypeView();
        break;
      case "confirm-delete":
        state.transactions = state.transactions.filter((t) => t.id !== state.editingTxId);
        state.editingTxId = null;
        state.confirmDelete = false;
        persistState();
        state.activeScreen = "transactions";
        renderAll();
        showToast("Expense deleted");
        break;
      case "toggle-donut-cat": {
        const cat = actBtn.getAttribute("data-cat");
        state.selectedDonutCat = state.selectedDonutCat === cat ? null : cat;
        renderPrototypeView();
        break;
      }
      case "set-range":
        state.insightsRange = actBtn.getAttribute("data-range");
        state.selectedDonutCat = null;
        renderPrototypeView();
        break;
      case "toggle-theme":
        state.theme = state.theme === "dark" ? "light" : "dark";
        persistState();
        renderAll();
        break;
      case "toggle-compact":
        state.compact = !state.compact;
        persistState();
        renderAll();
        break;
      case "export-csv":
        exportCsvFile();
        break;
      case "load-overbudget":
        loadOverBudgetDemo();
        break;
      case "reset-data":
        resetDemoData();
        break;
    }
  });

  document.addEventListener("input", (e) => {
    const el = e.target;
    const action = el.getAttribute("data-action");
    const field = el.getAttribute("data-field");

    if (field) {
      state.formDraft[field] = el.value;
      if (state.formErrors[field]) {
        delete state.formErrors[field];
        renderPrototypeView();
        const ref = document.getElementById("form-" + field);
        if (ref) { ref.focus(); }
      }
      return;
    }

    if (action === "search-input") {
      state.searchQuery = el.value;
      const pos = el.selectionStart;
      renderPrototypeView();
      const input = document.getElementById("tx-search-input");
      if (input) {
        input.focus();
        try { input.setSelectionRange(pos, pos); } catch (_e) {}
      }
      return;
    }

    if (action === "cat-budget-input") {
      const cat = el.getAttribute("data-cat");
      const val = Math.max(0, Number(el.value) || 0);
      state.budgets.categories[cat] = val;
      persistState();
      // Keep sibling slider/input synchronized without losing focus
      const card = el.closest(".card");
      if (card) {
        card.querySelectorAll('[data-action="cat-budget-input"]').forEach((peer) => {
          if (peer !== el) peer.value = String(Math.round(val));
        });
      }
      // Refresh status smoothly on change event below for clean drag UX
      return;
    }

    if (action === "set-monthly-budget") {
      const val = Math.max(100, Number(el.value) || 100);
      state.budgets.monthly = val;
      persistState();
    }
  });

  document.addEventListener("change", (e) => {
    const el = e.target;
    const action = el.getAttribute("data-action");

    if (action === "change-month") {
      state.selectedMonth = el.value;
      state.selectedDonutCat = null;
      persistState();
      renderAll();
    } else if (action === "change-sort") {
      state.sortBy = el.value;
      renderPrototypeView();
    } else if (action === "currency-select") {
      state.currency = el.value;
      persistState();
      renderAll();
    } else if (action === "cat-budget-input" || action === "set-monthly-budget") {
      renderPrototypeView();
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target && e.target.id === "expense-form") {
      e.preventDefault();
      handleSaveForm();
    }
  });

  // Static shell buttons
  const themeToggle = document.getElementById("theme-toggle-btn");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      persistState();
      renderAll();
    });
  }

  document.getElementById("demo-empty-search-btn")?.addEventListener("click", () => {
    state.studioView = "prototype";
    state.activeScreen = "transactions";
    state.searchQuery = "zz-no-match";
    state.filterCategory = "all";
    renderAll();
  });

  document.getElementById("demo-over-budget-btn")?.addEventListener("click", loadOverBudgetDemo);
  document.getElementById("demo-reset-btn")?.addEventListener("click", resetDemoData);

  // Initial render
  renderAll();
})();
