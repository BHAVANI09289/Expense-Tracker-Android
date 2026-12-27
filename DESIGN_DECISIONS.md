# ClearSpend — Design Decisions, Assumptions & Licensing Log

**Project:** Expense Tracker (Simulated)  
**Deliverable:** Interactive Mobile-First Screen Design Prototype + Design System  
**Simulated Reference Date:** December 27, 2026 (`2026-12-27`)  

---

## 1. Screen Inventory

| ID | Screen | Primary Purpose | Key States Covered |
| --- | --- | --- | --- |
| **S1** | Welcome Setup (`Onboarding`) | Sets local/simulated expectation, currency symbol, and monthly target | Default, currency switched |
| **S2** | Home Dashboard (`Overview`) | Monthly budget remaining, 7-day spending rhythm, alerts, recent activity | On track, near limit, over budget, empty |
| **S3** | Transactions (`Ledger`) | Date-grouped searchable expense log with category chips, sorting, and CSV export | Populated, filtered, sorted, empty search |
| **S4** | Add / Edit Sheet | Focused expense creation and editing form | Create, edit, validation errors, inline delete confirm |
| **S5** | Budgets (`Limits`) | Overall cap and adjustable per-category spending limits | On track, near limit (≥ 75%), over budget (≥ 100%), over-allocated warning |
| **S6** | Insights (`Analytics`) | Inline SVG donut breakdown, 3-month comparison chart, dynamic takeaways | This month, 3-month view, highlighted category slice |
| **S7** | Settings (`Data Controls`) | Theme, density, currency display, CSV export, demo state loaders, reset | Light mode, dark mode, compact density |

---

## 2. Explicit Assumptions

1. **Platform & Viewport:** No target platform or device dimensions were supplied. We designed a **mobile-first interface (390 × 820 px)** presented inside a responsive desktop studio shell with an **All Screens Board** so reviewers can inspect every screen simultaneously or interact with it directly.
2. **User Persona:** Single individual user (*Sam Rivera*, completely fictional) tracking personal monthly cash outflows.
3. **Expense Scope:** Outgoing personal expenses only (no income tracking, split bills, multi-account transfers, investments, or tax categories).
4. **Reference Date:** Fixed to `2026-12-27` so daily average spend, days remaining in December, and the 7-day activity window remain deterministic across runs.
5. **Currency Behavior:** Defaults to USD (`$`). Switching to INR (`₹`) or EUR (`€`) changes the display symbol only — no live FX conversion is performed because no exchange-rate feed was supplied.
6. **Offline / No Backend:** All state lives in browser `localStorage` with a one-click reset. No network calls, authentication, or real bank connections are used.

---

## 3. Design Decisions & Rationale

| Decision | Rationale |
| --- | --- |
| **Lead with "Remaining Budget" on S2** | Helps users make immediate spending decisions ("how much is left?") instead of doing mental subtraction. |
| **Dual-signal budget states (color + label)** | Thresholds (`< 75%` On track, `75–99%` Near limit, `≥ 100%` Over budget) pair semantic colors with explicit text badges for color-vision accessibility. |
| **Dedicated 7-day chart + 3-month comparison** | Separates short-term spending spikes (S2) from structural monthly trends (S6). |
| **Zero-dependency inline SVGs** | Hand-authored icons and charts keep bundle crisp at all DPIs, work offline via `file://`, and avoid external licensing risk. |
| **System font stack + tabular numerals** | Guarantees instant rendering without webfont downloads while keeping monetary columns visually aligned. |
| **Inline validation & delete confirmation** | Keeps focus inside the mobile screen frame and avoids blocking native browser `alert()`/`confirm()` popups. |
| **Persistent "Simulated Data" cues** | Prevents demo figures from ever being mistaken for real personal financial records. |

---

## 4. Supplied & Licensed Inputs Log

No external assets, datasets, or libraries were supplied or imported. Every artifact below is original work created for this project or built into the user's operating system:

| Input / Asset | Location | Source / License |
| --- | --- | --- |
| Synthetic transactions (38 baseline + 3 over-budget demo items) | `js/data.js` | Original synthetic placeholder data; zero real PII or banking records |
| Default category list & monthly budgets | `js/data.js` | Original simulated values |
| 32 UI & category icons (24×24 stroke SVGs) | `js/icons.js` | Original geometric vector paths authored for this project |
| Chart renderers (mini bar, donut, 3-month bar) | `js/charts.js` | Original inline SVG generators; zero chart libraries |
| Layout, theme tokens, and interactive prototype | `index.html`, `styles.css`, `js/app.js` | Original HTML/CSS/JS; zero CDN/npm runtime dependencies |
| Typography | OS system stack | Built-in platform fonts (`-apple-system`, `Segoe UI`, `Roboto`, etc.) |
| External URLs / stock images / webfonts | **None** | Confirmed automatically by `tests/validate.mjs` |

---

## 5. Known Limitations

- **No backend or cloud sync:** Data is stored per browser in `localStorage` and cleared if site data is wiped.
- **No currency conversion:** Changing `$` / `₹` / `€` updates formatting symbols only, not numeric values.
- **No recurring auto-posting:** The "Mark as recurring" toggle adds a visual indicator without scheduling future transactions.
- **No receipt OCR / photo upload:** Omitted to stay strictly offline with no unlicensed sample imagery or external APIs.
- **No unit localization beyond `en-US` formatting:** Dates and grouping separators follow `en-US` conventions (`1,234.56`).
- **Fixed simulated history window:** Demo months cover `Oct 2026` – `Dec 2026`.
