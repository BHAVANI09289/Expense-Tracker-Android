/*
 * ClearSpend — Pure Inline SVG Charts
 * File: js/charts.js
 * License: 100% original SVG chart renderers. Zero external charting libraries.
 */

(function (global) {
  "use strict";

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderMiniBarChart(series, formatMoneyFn, currency) {
    const width = 310;
    const height = 104;
    const padX = 12;
    const padTop = 18;
    const padBottom = 24;
    const innerW = width - padX * 2;
    const innerH = height - padTop - padBottom;
    const maxVal = Math.max(1, ...series.map((d) => d.total));
    const slotW = innerW / Math.max(series.length, 1);
    const barW = Math.min(26, slotW * 0.56);

    const bars = series.map((d, idx) => {
      const h = d.total > 0 ? Math.max(4, (d.total / maxVal) * innerH) : 3;
      const x = padX + idx * slotW + (slotW - barW) / 2;
      const y = padTop + innerH - h;
      const isPeak = d.total === maxVal && d.total > 0;
      const fill = d.total === 0 ? "var(--chart-empty)" : isPeak ? "var(--primary)" : "var(--chart-bar)";
      const labelAmt = d.total > 0 ? formatMoneyFn(d.total, currency, { compact: true }) : "0";
      return (
        '<g class="chart-bar-group">' +
          '<title>' + escapeXml(d.date + ": " + formatMoneyFn(d.total, currency)) + "</title>" +
          '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="5" fill="' + fill + '"/>' +
          (isPeak
            ? '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" text-anchor="middle" class="chart-val-label">' + escapeXml(labelAmt) + "</text>"
            : "") +
          '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (height - 6) + '" text-anchor="middle" class="chart-axis-label">' + escapeXml(d.label) + "</text>" +
        "</g>"
      );
    }).join("");

    return (
      '<svg class="cs-chart" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="7-day spending bar chart">' +
        '<line x1="' + padX + '" y1="' + (padTop + innerH) + '" x2="' + (width - padX) + '" y2="' + (padTop + innerH) + '" stroke="var(--border)" stroke-width="1"/>' +
        bars +
      "</svg>"
    );
  }

  function renderDonutChart(segments, totalLabel, totalValueText, activeCategoryId) {
    const size = 180;
    const cx = size / 2;
    const cy = size / 2;
    const r = 64;
    const strokeW = 24;
    const circ = 2 * Math.PI * r;
    const sum = segments.reduce((acc, s) => acc + s.value, 0);

    if (sum <= 0) {
      return (
        '<svg class="cs-donut" viewBox="0 0 ' + size + " " + size + '" role="img" aria-label="No spending data for donut chart">' +
          '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="var(--border)" stroke-width="' + strokeW + '"/>' +
          '<text x="' + cx + '" y="' + (cy + 5) + '" text-anchor="middle" class="donut-center-val">0</text>' +
        "</svg>"
      );
    }

    let offset = 0;
    const arcs = segments
      .filter((s) => s.value > 0)
      .map((s) => {
        const frac = s.value / sum;
        const dash = Math.max(0, frac * circ - 1.5);
        const gap = Math.max(0, circ - dash);
        const isActive = !activeCategoryId || activeCategoryId === s.id;
        const opacity = isActive ? "1" : "0.28";
        const el =
          '<circle class="donut-seg" data-cat="' + escapeXml(s.id) + '" ' +
          'cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" ' +
          'stroke="' + escapeXml(s.color) + '" stroke-width="' + (activeCategoryId === s.id ? strokeW + 4 : strokeW) + '" ' +
          'stroke-dasharray="' + dash.toFixed(2) + " " + gap.toFixed(2) + '" ' +
          'stroke-dashoffset="' + (-offset).toFixed(2) + '" ' +
          'transform="rotate(-90 ' + cx + " " + cy + ')" opacity="' + opacity + '">' +
            '<title>' + escapeXml(s.name + ": " + (frac * 100).toFixed(1) + "%") + "</title>" +
          "</circle>";
        offset += frac * circ;
        return el;
      })
      .join("");

    return (
      '<svg class="cs-donut" viewBox="0 0 ' + size + " " + size + '" role="img" aria-label="Category spending donut chart">' +
        arcs +
        '<text x="' + cx + '" y="' + (cy - 6) + '" text-anchor="middle" class="donut-center-lbl">' + escapeXml(totalLabel) + "</text>" +
        '<text x="' + cx + '" y="' + (cy + 15) + '" text-anchor="middle" class="donut-center-val">' + escapeXml(totalValueText) + "</text>" +
      "</svg>"
    );
  }

  function renderMonthlyComparisonChart(items, budgetTarget, formatMoneyFn, currency) {
    const width = 320;
    const height = 148;
    const padX = 24;
    const padTop = 20;
    const padBottom = 26;
    const innerW = width - padX * 2;
    const innerH = height - padTop - padBottom;
    const maxVal = Math.max(budgetTarget * 1.15, ...items.map((i) => i.total), 100);
    const slotW = innerW / Math.max(items.length, 1);
    const barW = Math.min(46, slotW * 0.52);

    const budgetY = padTop + innerH - (budgetTarget / maxVal) * innerH;

    const bars = items.map((item, idx) => {
      const h = item.total > 0 ? Math.max(4, (item.total / maxVal) * innerH) : 2;
      const x = padX + idx * slotW + (slotW - barW) / 2;
      const y = padTop + innerH - h;
      const over = item.total > budgetTarget;
      const fill = over ? "var(--danger)" : item.active ? "var(--primary)" : "var(--chart-bar)";
      return (
        "<g>" +
          '<title>' + escapeXml(item.label + ": " + formatMoneyFn(item.total, currency)) + "</title>" +
          '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="6" fill="' + fill + '"/>' +
          '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle" class="chart-val-label">' + escapeXml(formatMoneyFn(item.total, currency, { compact: true })) + "</text>" +
          '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (height - 7) + '" text-anchor="middle" class="chart-axis-label">' + escapeXml(item.label) + "</text>" +
        "</g>"
      );
    }).join("");

    return (
      '<svg class="cs-chart" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Monthly spending comparison bar chart">' +
        '<line x1="' + padX + '" y1="' + (padTop + innerH) + '" x2="' + (width - padX) + '" y2="' + (padTop + innerH) + '" stroke="var(--border)" stroke-width="1"/>' +
        bars +
        '<line x1="' + padX + '" y1="' + budgetY.toFixed(1) + '" x2="' + (width - padX) + '" y2="' + budgetY.toFixed(1) + '" stroke="var(--text-secondary)" stroke-width="1.4" stroke-dasharray="4 4"/>' +
        '<text x="' + (width - padX) + '" y="' + (Math.max(11, budgetY - 4)).toFixed(1) + '" text-anchor="end" class="chart-ref-label">Cap ' + escapeXml(formatMoneyFn(budgetTarget, currency, { compact: true })) + "</text>" +
      "</svg>"
    );
  }

  global.ClearSpendCharts = {
    renderMiniBarChart,
    renderDonutChart,
    renderMonthlyComparisonChart
  };
})(typeof window !== "undefined" ? window : globalThis);
