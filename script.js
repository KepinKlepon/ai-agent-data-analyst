/* =========================================================
   script.js — Sales Dashboard Logic
   - Fetches & parses CSV
   - Populates filter dropdowns
   - Renders / updates all Chart.js charts
   - Handles filter changes dynamically
   ========================================================= */

// ── CONSTANTS ────────────────────────────────────────────

/** Path to the CSV file (must be in the same directory or served via HTTP) */
const CSV_FILE = '200_sales_data.csv';

/** Shared colour palette used across charts */
const PALETTE = [
  '#6366f1', '#8b5cf6', '#0ea5e9', '#10b981',
  '#f59e0b', '#ef4444', '#ec4899', '#14b8a6',
  '#f97316', '#84cc16', '#a855f7', '#06b6d4'
];

// ── STATE ────────────────────────────────────────────────

/** Full parsed dataset (array of row objects) */
let allData = [];

/** Chart instances — stored so they can be destroyed & re-created on filter change */
const charts = {};

// ── CSV PARSER ────────────────────────────────────────────

/**
 * Minimal CSV parser that handles comma-separated values.
 * Returns an array of objects keyed by the header row.
 * @param {string} text - Raw CSV text
 * @returns {Object[]}
 */
function parseCSV(text) {
  const lines = text.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim());
  return lines.slice(1).map(line => {
    const values = line.split(',');
    const row = {};
    headers.forEach((h, i) => {
      row[h] = (values[i] ?? '').trim();
    });
    return row;
  });
}

// ── DATA HELPERS ─────────────────────────────────────────

/** Return unique sorted values for a given field */
function unique(data, field) {
  return [...new Set(data.map(r => r[field]))].filter(Boolean).sort();
}

/** Sum numeric values of a field in the dataset */
function sum(data, field) {
  return data.reduce((acc, r) => acc + parseFloat(r[field] || 0), 0);
}

/** Average numeric values of a field */
function avg(data, field) {
  if (!data.length) return 0;
  return sum(data, field) / data.length;
}

/** Group by a field and sum another field — returns { label: value } */
function groupSum(data, groupField, sumField) {
  return data.reduce((acc, r) => {
    const key = r[groupField];
    acc[key] = (acc[key] || 0) + parseFloat(r[sumField] || 0);
    return acc;
  }, {});
}

/** Group by a field and count occurrences */
function groupCount(data, groupField) {
  return data.reduce((acc, r) => {
    const key = r[groupField];
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

/** Format a number as compact currency string (e.g. $1.23M) */
function fmtCurrency(n) {
  if (n >= 1_000_000) return '$' + (n / 1_000_000).toFixed(2) + 'M';
  if (n >= 1_000)     return '$' + (n / 1_000).toFixed(1) + 'K';
  return '$' + n.toFixed(2);
}

/** Format a number with thousands separator */
function fmtNum(n) {
  return Number(n).toLocaleString();
}

// ── FILTER LOGIC ─────────────────────────────────────────

/** Read current filter values from the DOM */
function getFilters() {
  return {
    region:   document.getElementById('filter-region').value,
    category: document.getElementById('filter-category').value,
    customer: document.getElementById('filter-customer').value,
    channel:  document.getElementById('filter-channel').value,
  };
}

/** Apply filters to allData and return filtered subset */
function applyFilters() {
  const f = getFilters();
  return allData.filter(r =>
    (!f.region   || r.Region            === f.region)   &&
    (!f.category || r.Product_Category  === f.category) &&
    (!f.customer || r.Customer_Type     === f.customer) &&
    (!f.channel  || r.Sales_Channel     === f.channel)
  );
}

/** Populate a <select> element with unique values from data */
function populateSelect(id, values) {
  const el = document.getElementById(id);
  const current = el.value; // preserve selection after re-populate
  // Keep the first default option, then add dynamic options
  while (el.options.length > 1) el.remove(1);
  values.forEach(v => {
    const opt = document.createElement('option');
    opt.value = opt.textContent = v;
    el.appendChild(opt);
  });
  el.value = current;
}

// ── KPI UPDATER ───────────────────────────────────────────

function updateKPIs(data) {
  document.getElementById('kpi-revenue').textContent =
    fmtCurrency(sum(data, 'Sales_Amount'));
  document.getElementById('kpi-transactions').textContent =
    fmtNum(data.length);
  document.getElementById('kpi-quantity').textContent =
    fmtNum(sum(data, 'Quantity_Sold'));
  document.getElementById('kpi-discount').textContent =
    (avg(data, 'Discount') * 100).toFixed(1) + '%';

  // Update row count badge
  document.getElementById('filter-count').textContent =
    `Showing ${data.length} of ${allData.length} records`;
}

// ── CHART HELPERS ─────────────────────────────────────────

/**
 * Destroy an existing chart instance (if any) and create a new one.
 * @param {string} id   - Canvas element id
 * @param {Object} cfg  - Chart.js config object
 */
function renderChart(id, cfg) {
  if (charts[id]) charts[id].destroy();
  const ctx = document.getElementById(id).getContext('2d');
  charts[id] = new Chart(ctx, cfg);
}

/** Shared Chart.js defaults */
const DEFAULTS = {
  animation: { duration: 500, easing: 'easeInOutQuart' },
  plugins: {
    legend: {
      labels: { font: { size: 11, family: '-apple-system, Segoe UI, sans-serif' }, boxWidth: 12 }
    },
    tooltip: {
      backgroundColor: 'rgba(31,35,40,0.9)',
      cornerRadius: 8,
      padding: 10,
      titleFont: { size: 12 },
      bodyFont: { size: 11 },
    }
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { font: { size: 10 } }
    },
    y: {
      grid: { color: '#f3f4f6' },
      ticks: { font: { size: 10 } }
    }
  }
};

// ── INDIVIDUAL CHART RENDERERS ────────────────────────────

/**
 * 1. Sales Trend — Monthly line chart
 */
function renderTrend(data) {
  // Aggregate sales by YYYY-MM
  const monthly = {};
  data.forEach(r => {
    const month = r.Sale_Date.slice(0, 7); // "2023-01"
    monthly[month] = (monthly[month] || 0) + parseFloat(r.Sales_Amount || 0);
  });
  const labels = Object.keys(monthly).sort();
  const values = labels.map(k => monthly[k]);

  renderChart('chart-trend', {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Revenue',
        data: values,
        borderColor: PALETTE[0],
        backgroundColor: 'rgba(99,102,241,0.08)',
        borderWidth: 2.5,
        pointBackgroundColor: PALETTE[0],
        pointRadius: 4,
        pointHoverRadius: 6,
        fill: true,
        tension: 0.4,
      }]
    },
    options: {
      ...DEFAULTS,
      plugins: { ...DEFAULTS.plugins },
      scales: {
        x: { ...DEFAULTS.scales.x },
        y: {
          ...DEFAULTS.scales.y,
          ticks: {
            ...DEFAULTS.scales.y.ticks,
            callback: v => fmtCurrency(v)
          }
        }
      }
    }
  });
}

/**
 * 2. Revenue per Region — Polar Area chart
 */
function renderRegion(data) {
  const grouped = groupSum(data, 'Region', 'Sales_Amount');
  const labels  = Object.keys(grouped);
  const values  = labels.map(k => grouped[k]);

  // Semi-transparent fills to show the radial grid beneath
  const bgColors    = PALETTE.slice(0, labels.length).map(c => c + 'cc');
  const borderColors = PALETTE.slice(0, labels.length);

  renderChart('chart-region', {
    type: 'polarArea',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: bgColors,
        borderColor: borderColors,
        borderWidth: 2,
        hoverBackgroundColor: PALETTE.slice(0, labels.length),
      }]
    },
    options: {
      animation: DEFAULTS.animation,
      plugins: {
        ...DEFAULTS.plugins,
        tooltip: {
          ...DEFAULTS.plugins.tooltip,
          callbacks: {
            label: ctx => ` ${ctx.label}: ${fmtCurrency(ctx.raw)}`
          }
        }
      },
      scales: {
        r: {
          grid: { color: '#e5e7eb' },
          ticks: {
            display: false,         // hide numeric ring labels for cleaner look
            backdropColor: 'transparent',
          },
          beginAtZero: true,
        }
      },
      startAngle: -Math.PI / 2,   // start from the top (12 o'clock)
    }
  });
}

/**
 * 3. Revenue per Product Category — Horizontal Bar
 */
function renderCategory(data) {
  const grouped = groupSum(data, 'Product_Category', 'Sales_Amount');
  const labels  = Object.keys(grouped).sort((a, b) => grouped[b] - grouped[a]);
  const values  = labels.map(k => grouped[k]);

  renderChart('chart-category', {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Revenue',
        data: values,
        backgroundColor: PALETTE.slice(0, labels.length),
        borderRadius: 6,
        borderSkipped: false,
      }]
    },
    options: {
      ...DEFAULTS,
      indexAxis: 'y',
      plugins: {
        ...DEFAULTS.plugins,
        legend: { display: false },
        tooltip: {
          ...DEFAULTS.plugins.tooltip,
          callbacks: { label: ctx => ` ${fmtCurrency(ctx.raw)}` }
        }
      },
      scales: {
        x: { ...DEFAULTS.scales.x, ticks: { callback: v => fmtCurrency(v) } },
        y: { grid: { display: false }, ticks: { font: { size: 11 } } }
      }
    }
  });
}

/**
 * 4. Sales per Sales Representative — Vertical Bar
 */
function renderSalesRep(data) {
  const grouped = groupSum(data, 'Sales_Rep', 'Sales_Amount');
  const labels  = Object.keys(grouped).sort((a, b) => grouped[b] - grouped[a]);
  const values  = labels.map(k => grouped[k]);

  renderChart('chart-salesrep', {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Revenue',
        data: values,
        backgroundColor: PALETTE,
        borderRadius: 6,
        borderSkipped: false,
      }]
    },
    options: {
      ...DEFAULTS,
      plugins: {
        ...DEFAULTS.plugins,
        legend: { display: false },
        tooltip: {
          ...DEFAULTS.plugins.tooltip,
          callbacks: { label: ctx => ` ${fmtCurrency(ctx.raw)}` }
        }
      },
      scales: {
        x: { ...DEFAULTS.scales.x },
        y: { ...DEFAULTS.scales.y, ticks: { callback: v => fmtCurrency(v) } }
      }
    }
  });
}

/**
 * 5. Customer Type Distribution — Pie chart
 */
function renderCustType(data) {
  const grouped = groupCount(data, 'Customer_Type');
  const labels  = Object.keys(grouped);
  const values  = labels.map(k => grouped[k]);

  renderChart('chart-custtype', {
    type: 'pie',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: [PALETTE[0], PALETTE[2]],
        borderWidth: 2,
        borderColor: '#fff',
        hoverOffset: 8,
      }]
    },
    options: {
      animation: DEFAULTS.animation,
      plugins: { ...DEFAULTS.plugins }
    }
  });
}

/**
 * 6. Payment Method Usage — Doughnut chart
 */
function renderPayment(data) {
  const grouped = groupCount(data, 'Payment_Method');
  const labels  = Object.keys(grouped);
  const values  = labels.map(k => grouped[k]);

  renderChart('chart-payment', {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: [PALETTE[3], PALETTE[4], PALETTE[5]],
        borderWidth: 2,
        borderColor: '#fff',
        hoverOffset: 8,
      }]
    },
    options: {
      animation: DEFAULTS.animation,
      plugins: { ...DEFAULTS.plugins },
      cutout: '55%',
    }
  });
}

/**
 * 7. Sales Channel Distribution — Pie chart
 */
function renderChannel(data) {
  const grouped = groupCount(data, 'Sales_Channel');
  const labels  = Object.keys(grouped);
  const values  = labels.map(k => grouped[k]);

  renderChart('chart-channel', {
    type: 'pie',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: [PALETTE[6], PALETTE[7]],
        borderWidth: 2,
        borderColor: '#fff',
        hoverOffset: 8,
      }]
    },
    options: {
      animation: DEFAULTS.animation,
      plugins: { ...DEFAULTS.plugins }
    }
  });
}

/**
 * 8. Discount vs Sales Amount — Scatter Plot
 */
function renderScatter(data) {
  // Map each record to {x: Discount %, y: Sales_Amount}
  const points = data.map(r => ({
    x: parseFloat(r.Discount || 0) * 100,   // convert to %
    y: parseFloat(r.Sales_Amount || 0),
  }));

  renderChart('chart-scatter', {
    type: 'scatter',
    data: {
      datasets: [{
        label: 'Sale',
        data: points,
        backgroundColor: 'rgba(99,102,241,0.35)',
        borderColor: 'rgba(99,102,241,0.6)',
        borderWidth: 1,
        pointRadius: 5,
        pointHoverRadius: 7,
      }]
    },
    options: {
      ...DEFAULTS,
      plugins: {
        ...DEFAULTS.plugins,
        legend: { display: false },
        tooltip: {
          ...DEFAULTS.plugins.tooltip,
          callbacks: {
            label: ctx =>
              ` Discount: ${ctx.parsed.x.toFixed(0)}%  |  Sales: ${fmtCurrency(ctx.parsed.y)}`
          }
        }
      },
      scales: {
        x: {
          ...DEFAULTS.scales.x,
          title: { display: true, text: 'Discount (%)', font: { size: 11 } },
          ticks: { callback: v => v + '%' }
        },
        y: {
          ...DEFAULTS.scales.y,
          title: { display: true, text: 'Sales Amount', font: { size: 11 } },
          ticks: { callback: v => fmtCurrency(v) }
        }
      }
    }
  });
}

/**
 * 9. Top 10 Highest Sales Transactions — Horizontal Bar
 */
function renderTop10(data) {
  // Sort by Sales_Amount descending, take top 10
  const top = [...data]
    .sort((a, b) => parseFloat(b.Sales_Amount) - parseFloat(a.Sales_Amount))
    .slice(0, 10);

  const labels = top.map((r, i) => `#${i + 1} — ID ${r.Product_ID} (${r.Sales_Rep})`);
  const values = top.map(r => parseFloat(r.Sales_Amount));

  renderChart('chart-top10', {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Sales Amount',
        data: values,
        backgroundColor: PALETTE.slice(0, 10),
        borderRadius: 6,
        borderSkipped: false,
      }]
    },
    options: {
      ...DEFAULTS,
      indexAxis: 'y',
      plugins: {
        ...DEFAULTS.plugins,
        legend: { display: false },
        tooltip: {
          ...DEFAULTS.plugins.tooltip,
          callbacks: { label: ctx => ` ${fmtCurrency(ctx.raw)}` }
        }
      },
      scales: {
        x: { ...DEFAULTS.scales.x, ticks: { callback: v => fmtCurrency(v) } },
        y: { grid: { display: false }, ticks: { font: { size: 10 } } }
      }
    }
  });
}

/**
 * 10. Quantity Sold per Category — Grouped Bar
 */
function renderQtyCategory(data) {
  const grouped = groupSum(data, 'Product_Category', 'Quantity_Sold');
  const labels  = Object.keys(grouped).sort((a, b) => grouped[b] - grouped[a]);
  const values  = labels.map(k => grouped[k]);

  renderChart('chart-qty-category', {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Quantity Sold',
        data: values,
        backgroundColor: PALETTE.slice(0, labels.length),
        borderRadius: 6,
        borderSkipped: false,
      }]
    },
    options: {
      ...DEFAULTS,
      plugins: {
        ...DEFAULTS.plugins,
        legend: { display: false },
        tooltip: {
          ...DEFAULTS.plugins.tooltip,
          callbacks: { label: ctx => ` ${fmtNum(ctx.raw)} units` }
        }
      },
      scales: {
        x: { ...DEFAULTS.scales.x },
        y: { ...DEFAULTS.scales.y, ticks: { callback: v => fmtNum(v) } }
      }
    }
  });
}

// ── MAIN UPDATE FUNCTION ─────────────────────────────────

/**
 * Called whenever filters change — re-computes filtered data
 * and re-renders all charts and KPIs.
 */
function updateDashboard() {
  const data = applyFilters();
  updateKPIs(data);
  renderTrend(data);
  renderRegion(data);
  renderCategory(data);
  renderSalesRep(data);
  renderCustType(data);
  renderPayment(data);
  renderChannel(data);
  renderScatter(data);
  renderTop10(data);
  renderQtyCategory(data);
}

// ── INITIALISATION ────────────────────────────────────────

/**
 * Bootstrap: fetch CSV, parse, populate selects, initial render.
 */
async function init() {
  try {
    const response = await fetch(CSV_FILE);
    if (!response.ok) throw new Error(`Could not load ${CSV_FILE}: ${response.statusText}`);
    const text = await response.text();

    // Parse CSV into array of objects
    allData = parseCSV(text);

    // Show metadata in header
    document.getElementById('data-info').textContent =
      `${allData.length} records · ${CSV_FILE}`;

    // Populate filter dropdowns with unique values from full dataset
    populateSelect('filter-region',   unique(allData, 'Region'));
    populateSelect('filter-category', unique(allData, 'Product_Category'));
    populateSelect('filter-customer', unique(allData, 'Customer_Type'));
    populateSelect('filter-channel',  unique(allData, 'Sales_Channel'));

    // Attach filter change listeners
    ['filter-region', 'filter-category', 'filter-customer', 'filter-channel']
      .forEach(id => document.getElementById(id).addEventListener('change', updateDashboard));

    // Reset button
    document.getElementById('btn-reset').addEventListener('click', () => {
      ['filter-region', 'filter-category', 'filter-customer', 'filter-channel']
        .forEach(id => { document.getElementById(id).value = ''; });
      updateDashboard();
    });

    // Initial render with unfiltered data
    updateDashboard();

  } catch (err) {
    console.error(err);
    document.getElementById('data-info').textContent = '⚠ Error loading data';
    alert('Failed to load CSV data. Make sure the file is served over HTTP.\n' + err.message);
  }
}

// Run on DOM ready
document.addEventListener('DOMContentLoaded', init);
