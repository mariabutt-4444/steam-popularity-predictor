import { api } from '../api.js';
import {
  el,
  clearEl,
  createIcon,
  createSpinner,
  getCssVar,
  getChartTooltipTheme,
} from '../utils.js';

export function renderDashboard(container, { navigate }) {
  const controller = new AbortController();
  const charts = [];

  function destroyCharts() {
    while (charts.length > 0) {
      const ch = charts.pop();
      if (ch) ch.destroy();
    }
  }

  function showLoading() {
    clearEl(container);
    container.appendChild(createSpinner('lg'));
  }

  function showError(message) {
    clearEl(container);
    container.appendChild(
      el('div', { className: 'error-panel' }, [
        el('div', { className: 'error-panel-title' }, [
          createIcon('alert-triangle', { size: 20 }),
          'Error Loading Dashboard',
        ]),
        el('p', { className: 'error-panel-text', text: message }),
      ])
    );
  }

  function buildKpiCard({ label, icon, iconVariant, value, note, positiveNote = false }) {
    return el('div', { className: 'card card-kpi' }, [
      el('div', { className: 'kpi-top' }, [
        el('span', { className: 'kpi-label', text: label }),
        el('div', { className: `kpi-icon-box ${iconVariant}` }, [
          createIcon(icon, { size: 20 }),
        ]),
      ]),
      el('div', { className: 'kpi-value', text: value }),
      el('span', {
        className: positiveNote ? 'kpi-note kpi-note-positive' : 'kpi-note',
        text: note,
      }),
    ]);
  }

  function renderView({ tierData, yearlyData, summaryData, freeVsPaidData, rejectedCount }) {
    clearEl(container);
    destroyCharts();

    let totalGames = 1500;
    let medianPrice = 3.99;
    if (summaryData && summaryData.rows) {
      const priceRow = summaryData.rows.find((r) => r[0] === 'price');
      if (priceRow) {
        totalGames = Number(priceRow[1]) || 1500;
        medianPrice = Number(priceRow[6]) || 3.99;
      }
    }

    let pctFree = 5.7;
    if (freeVsPaidData && freeVsPaidData.rows) {
      const freeRow = freeVsPaidData.rows.find((r) => r[0] === 'Free');
      if (freeRow) {
        pctFree = Number(freeRow[2]) || 5.7;
      }
    }

    const pieChartData = (tierData?.rows || []).map((r) => ({
      name: String(r[0]),
      count: Number(r[1]),
      pct: Number(r[2]),
    }));

    const lineChartData = (yearlyData?.rows || []).map((r) => ({
      year: String(r[0]),
      count: Number(r[1]),
      avgPrice: Number(r[2]),
    }));

    // Hero Banner
    const heroBanner = el('div', { className: 'hero-banner' }, [
      el('div', {}, [
        el('h1', { className: 'page-title', text: 'Steam Game Popularity Predictor' }),
        el('p', {
          className: 'hero-subtitle',
          text: 'Stage 1: Production ETL Pipeline & Structured Exploratory Data Analysis. Architected for Stage 2 (scikit-learn) and Stage 3 (PyTorch + MLflow).',
        }),
      ]),
      el('div', {}, [
        el(
          'button',
          {
            type: 'button',
            className: 'btn-primary',
            onClick: () => navigate('eda'),
          },
          ['Explore EDA', createIcon('arrow-right', { size: 16 })]
        ),
      ]),
    ]);

    // KPI Cards Grid
    const kpiGrid = el('div', { className: 'kpi-grid' }, [
      buildKpiCard({
        label: 'Total Validated Games',
        icon: 'gamepad-2',
        iconVariant: 'kpi-icon-primary',
        value: totalGames.toLocaleString(),
        note: 'Cleaned & normalized in SQLite',
        positiveNote: true,
      }),
      buildKpiCard({
        label: 'Free-to-Play Ratio',
        icon: 'gift',
        iconVariant: 'kpi-icon-success',
        value: `${pctFree}%`,
        note: `${Math.round((totalGames * pctFree) / 100)} games F2P model`,
      }),
      buildKpiCard({
        label: 'Median Launch Price',
        icon: 'dollar-sign',
        iconVariant: 'kpi-icon-warning',
        value: `$${medianPrice.toFixed(2)}`,
        note: 'Indie baseline sweetspot',
      }),
      buildKpiCard({
        label: 'Rejected (Dead-letter)',
        icon: 'alert-triangle',
        iconVariant: 'kpi-icon-secondary',
        value: String(rejectedCount),
        note: 'Zero silent drops / 100% audited',
        positiveNote: true,
      }),
    ]);

    // Tier Donut Card
    const tierCanvas = el('canvas');
    const tierLegend = el(
      'div',
      { className: 'tier-legend-grid' },
      pieChartData.map((item) =>
        el('div', { className: 'tier-legend-item' }, [
          el('span', { className: 'tier-legend-name', text: item.name }),
          el('span', { className: 'tier-legend-val', text: `${item.count} (${item.pct}%)` }),
        ])
      )
    );

    const tierCard = el('div', { className: 'card card-padded chart-card' }, [
      el('div', {}, [
        el('div', { className: 'chart-header' }, [
          el('h2', { className: 'section-heading' }, [
            createIcon('layers', { size: 16, className: 'icon-accent-secondary' }),
            'Popularity Tier Distribution',
          ]),
          el('span', { className: 'badge-highlight', text: '68.7% / 22.7% / 8.7%' }),
        ]),
        el('p', {
          className: 'chart-sub',
          text: 'Low (≤20k), Medium (20k-200k), High (>200k owners)',
        }),
      ]),
      el('div', { className: 'chart-box-256' }, [tierCanvas]),
      tierLegend,
    ]);

    // Yearly Releases Line Card
    const yearlyCanvas = el('canvas');
    const yearlyCard = el('div', { className: 'card card-padded chart-card chart-span-2' }, [
      el('div', {}, [
        el('div', { className: 'chart-header' }, [
          el('h2', { className: 'section-heading' }, [
            createIcon('trending-up', { size: 16, className: 'icon-accent-secondary' }),
            'Yearly Release Momentum',
          ]),
          el('span', { className: 'chart-label-muted', text: 'Catalog progression' }),
        ]),
        el('p', {
          className: 'chart-sub',
          text: 'Reflects the explosion of indie titles leading up to 2018 peak',
        }),
      ]),
      el('div', { className: 'chart-box-256' }, [yearlyCanvas]),
      el('p', {
        className: 'chart-insight-note',
        text: yearlyData?.insight || '',
      }),
    ]);

    const chartsGrid = el('div', { className: 'charts-grid' }, [tierCard, yearlyCard]);
    const wrapper = el('div', { className: 'space-y-8' }, [heroBanner, kpiGrid, chartsGrid]);
    container.appendChild(wrapper);

    // Initialize Chart.js charts using CSS theme variables
    if (window.Chart) {
      const tierColorMap = {
        Low: getCssVar('--text-muted'),
        Medium: getCssVar('--accent-secondary'),
        High: getCssVar('--accent-tertiary'),
      };
      const tooltipTheme = getChartTooltipTheme();
      const cardBg = getCssVar('--bg-card');
      const borderColor = getCssVar('--border');
      const mutedColor = getCssVar('--text-muted');
      const lineColor = getCssVar('--accent-secondary');

      charts.push(
        new window.Chart(tierCanvas, {
          type: 'doughnut',
          data: {
            labels: pieChartData.map((d) => d.name),
            datasets: [
              {
                data: pieChartData.map((d) => d.count),
                backgroundColor: pieChartData.map(
                  (d) => tierColorMap[d.name] || mutedColor
                ),
                borderColor: cardBg,
                borderWidth: 3,
                hoverOffset: 4,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
              legend: { display: false },
              tooltip: {
                ...tooltipTheme,
                callbacks: {
                  label: (ctx) => {
                    const item = pieChartData[ctx.dataIndex];
                    return item ? ` ${item.name}: ${item.count} games (${item.pct}%)` : '';
                  },
                },
              },
            },
          },
        })
      );

      charts.push(
        new window.Chart(yearlyCanvas, {
          type: 'line',
          data: {
            labels: lineChartData.map((d) => d.year),
            datasets: [
              {
                label: 'Releases',
                data: lineChartData.map((d) => d.count),
                borderColor: lineColor,
                backgroundColor: lineColor,
                pointBackgroundColor: lineColor,
                pointRadius: 3,
                pointHoverRadius: 6,
                borderWidth: 3,
                tension: 0.3,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: tooltipTheme,
            },
            scales: {
              x: {
                grid: { color: borderColor },
                border: { color: borderColor },
                ticks: { color: mutedColor, font: { size: 11 } },
              },
              y: {
                grid: { color: borderColor },
                border: { color: borderColor },
                ticks: { color: mutedColor, font: { size: 11 } },
              },
            },
          },
        })
      );
    }
  }

  async function loadDashboard() {
    showLoading();
    try {
      const signal = controller.signal;
      const [tierData, yearlyData, summaryData, freeVsPaidData, rejectedRows] = await Promise.all([
        api.getStatsTable('popularity_tier_distribution', { signal }),
        api.getStatsTable('yearly_trends', { signal }),
        api.getStatsTable('summary_stats', { signal }),
        api.getStatsTable('free_vs_paid', { signal }),
        api.getRejected({ signal }),
      ]);
      if (signal.aborted) return;
      renderView({
        tierData,
        yearlyData,
        summaryData,
        freeVsPaidData,
        rejectedCount: rejectedRows.length,
      });
    } catch (err) {
      if (err.name === 'AbortError' || controller.signal.aborted) return;
      showError(err.message || 'Failed to load dashboard metrics');
    }
  }

  loadDashboard();

  return () => {
    controller.abort();
    destroyCharts();
  };
}
