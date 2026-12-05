import { api } from '../api.js';
import {
  el,
  clearEl,
  createIcon,
  createSpinner,
  getCssVar,
  getChartTooltipTheme,
} from '../utils.js';

function formatTableName(name) {
  return name
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function renderEdaExplorer(container) {
  const indexController = new AbortController();
  let tableController = null;
  let tableRequestId = 0;
  let activeChart = null;

  let tablesList = [];
  let activeTable = 'summary_stats';
  let currentTableData = null;
  let searchTerm = '';
  let viewMode = 'both';
  let isLoadingTable = true;

  function destroyChart() {
    if (activeChart) {
      activeChart.destroy();
      activeChart = null;
    }
  }

  // Build static structure so search input never loses focus
  const tabsContainer = el('div', { className: 'eda-tabs' });
  const insightTextEl = el('p', {
    className: 'insight-text',
    text: 'Loading analysis insight...',
  });

  const searchInput = el('input', {
    type: 'text',
    placeholder: 'Search table values...',
    className: 'input-control input-with-icon',
    onInput: (e) => {
      searchTerm = e.target.value;
      renderTableOnly();
    },
  });

  const viewAllBtn = el(
    'button',
    {
      type: 'button',
      className: 'view-btn active',
      onClick: () => setViewMode('both'),
    },
    ['All']
  );

  const viewChartBtn = el(
    'button',
    {
      type: 'button',
      className: 'view-btn',
      onClick: () => setViewMode('chart'),
    },
    [createIcon('bar-chart-2', { size: 14 }), 'Chart']
  );

  const viewTableBtn = el(
    'button',
    {
      type: 'button',
      className: 'view-btn',
      onClick: () => setViewMode('table'),
    },
    [createIcon('table', { size: 14 }), 'Table']
  );

  const downloadBtn = el(
    'button',
    {
      type: 'button',
      className: 'btn-secondary',
      onClick: downloadCsv,
    },
    [createIcon('download', { size: 14 }), 'Download CSV']
  );

  const contentArea = el('div', { className: 'space-y-6' });
  const chartSlot = el('div');
  const tableSlot = el('div');

  const pageEl = el('div', { className: 'space-y-6' }, [
    el('div', {}, [
      el('h1', { className: 'page-title', text: 'Exploratory Data Analysis Explorer' }),
      el('p', {
        className: 'page-subtitle',
        text: 'Explore all 9 structured EDA tables with auto-generated statistical insights and interactive visualizations.',
      }),
      tabsContainer,
    ]),
    el('div', { className: 'card card-padded space-y-6' }, [
      el('div', { className: 'insight-banner' }, [
        el('div', { className: 'insight-inner' }, [
          createIcon('sparkles', { size: 20, className: 'icon-accent-secondary' }),
          el('div', {}, [
            el('span', { className: 'insight-label', text: 'Auto-Generated Finding' }),
            insightTextEl,
          ]),
        ]),
      ]),
      el('div', { className: 'eda-toolbar' }, [
        el('div', { className: 'input-search-wrap eda-search-wrap' }, [
          el('span', { className: 'input-search-icon' }, [
            createIcon('search', { size: 16 }),
          ]),
          searchInput,
        ]),
        el('div', { className: 'eda-toolbar-actions' }, [
          el('div', { className: 'view-switcher' }, [
            viewAllBtn,
            viewChartBtn,
            viewTableBtn,
          ]),
          downloadBtn,
        ]),
      ]),
      contentArea,
    ]),
  ]);

  container.appendChild(pageEl);

  function setViewMode(mode) {
    viewMode = mode;
    viewAllBtn.classList.toggle('active', mode === 'both');
    viewChartBtn.classList.toggle('active', mode === 'chart');
    viewTableBtn.classList.toggle('active', mode === 'table');
    renderContentArea();
  }

  function renderTabs() {
    clearEl(tabsContainer);
    for (const tab of tablesList) {
      tabsContainer.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: `eda-tab-btn${activeTable === tab.table_name ? ' active' : ''}`,
            onClick: () => selectTable(tab.table_name),
          },
          [formatTableName(tab.table_name)]
        )
      );
    }
  }

  function downloadCsv() {
    if (!currentTableData) return;
    const header = currentTableData.columns.join(',');
    const rows = currentTableData.rows.map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    );
    const csvString = [header, ...rows].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${currentTableData.table_name}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function renderChartIntoSlot() {
    destroyChart();
    clearEl(chartSlot);

    if (viewMode !== 'both' && viewMode !== 'chart') return;
    if (!currentTableData || currentTableData.rows.length === 0) return;

    const rows = currentTableData.rows;
    const supportedChartTables = [
      'genre_performance',
      'price_band_distribution',
      'free_vs_paid',
      'platform_support',
      'yearly_trends',
      'popularity_tier_distribution',
    ];

    if (!supportedChartTables.includes(activeTable)) {
      chartSlot.appendChild(
        el('div', {
          className: 'chart-fallback-box',
          text: 'Visual representation ready in statistical table below.',
        })
      );
      return;
    }

    const canvas = el('canvas');
    chartSlot.appendChild(el('div', { className: 'chart-box-288' }, [canvas]));

    if (!window.Chart) return;

    const tooltipTheme = getChartTooltipTheme();
    const borderColor = getCssVar('--border');
    const mutedColor = getCssVar('--text-muted');
    const secondaryText = getCssVar('--text-secondary');
    const primaryAccent = getCssVar('--accent-primary');
    const secondaryAccent = getCssVar('--accent-secondary');
    const tertiaryAccent = getCssVar('--accent-tertiary');

    const baseScales = {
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
    };

    let chartConfig = null;

    if (activeTable === 'genre_performance') {
      const slice = rows.slice(0, 10);
      chartConfig = {
        type: 'bar',
        data: {
          labels: slice.map((r) => String(r[0])),
          datasets: [
            {
              label: 'Avg Owners (Mid)',
              data: slice.map((r) => Number(r[2])),
              backgroundColor: secondaryAccent,
              borderRadius: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: tooltipTheme },
          scales: {
            ...baseScales,
            x: {
              ...baseScales.x,
              ticks: { color: mutedColor, font: { size: 11 }, maxRotation: 25, minRotation: 25 },
            },
          },
        },
      };
    } else if (activeTable === 'price_band_distribution') {
      chartConfig = {
        type: 'bar',
        data: {
          labels: rows.map((r) => String(r[0])),
          datasets: [
            {
              label: 'Low Tier %',
              data: rows.map((r) => Number(r[4])),
              backgroundColor: mutedColor,
              stack: 'a',
            },
            {
              label: 'Medium Tier %',
              data: rows.map((r) => Number(r[5])),
              backgroundColor: secondaryAccent,
              stack: 'a',
            },
            {
              label: 'High Tier %',
              data: rows.map((r) => Number(r[6])),
              backgroundColor: tertiaryAccent,
              stack: 'a',
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: true,
              position: 'bottom',
              labels: { color: secondaryText, boxWidth: 12, padding: 14 },
            },
            tooltip: tooltipTheme,
          },
          scales: {
            x: { ...baseScales.x, stacked: true, ticks: { color: mutedColor, font: { size: 12 } } },
            y: {
              ...baseScales.y,
              stacked: true,
              ticks: {
                color: mutedColor,
                font: { size: 12 },
                callback: (val) => `${val}%`,
              },
            },
          },
        },
      };
    } else if (activeTable === 'free_vs_paid') {
      chartConfig = {
        type: 'bar',
        data: {
          labels: rows.map((r) => String(r[0])),
          datasets: [
            {
              label: 'Avg Owners',
              data: rows.map((r) => Number(r[3])),
              backgroundColor: primaryAccent,
              borderRadius: 4,
            },
            {
              label: 'Median Owners',
              data: rows.map((r) => Number(r[4])),
              backgroundColor: secondaryAccent,
              borderRadius: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: true,
              position: 'bottom',
              labels: { color: secondaryText, boxWidth: 12, padding: 14 },
            },
            tooltip: tooltipTheme,
          },
          scales: {
            x: { ...baseScales.x, ticks: { color: mutedColor, font: { size: 12 } } },
            y: { ...baseScales.y, ticks: { color: mutedColor, font: { size: 12 } } },
          },
        },
      };
    } else if (activeTable === 'platform_support') {
      chartConfig = {
        type: 'bar',
        data: {
          labels: rows.map((r) => String(r[0])),
          datasets: [
            {
              label: 'Total Titles',
              data: rows.map((r) => Number(r[1])),
              backgroundColor: primaryAccent,
              borderRadius: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: tooltipTheme },
          scales: {
            x: {
              ...baseScales.x,
              ticks: { color: mutedColor, font: { size: 11 }, maxRotation: 15, minRotation: 15 },
            },
            y: { ...baseScales.y, ticks: { color: mutedColor, font: { size: 12 } } },
          },
        },
      };
    } else if (activeTable === 'yearly_trends') {
      chartConfig = {
        type: 'bar',
        data: {
          labels: rows.map((r) => String(r[0])),
          datasets: [
            {
              label: 'Titles Released',
              data: rows.map((r) => Number(r[1])),
              backgroundColor: secondaryAccent,
              borderRadius: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: tooltipTheme },
          scales: baseScales,
        },
      };
    } else if (activeTable === 'popularity_tier_distribution') {
      chartConfig = {
        type: 'bar',
        data: {
          labels: rows.map((r) => String(r[0])),
          datasets: [
            {
              label: 'Games Count',
              data: rows.map((r) => Number(r[1])),
              backgroundColor: tertiaryAccent,
              borderRadius: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: tooltipTheme },
          scales: {
            x: { ...baseScales.x, ticks: { color: mutedColor, font: { size: 12 } } },
            y: { ...baseScales.y, ticks: { color: mutedColor, font: { size: 12 } } },
          },
        },
      };
    }

    if (chartConfig) {
      activeChart = new window.Chart(canvas, chartConfig);
    }
  }

  function renderTableOnly() {
    clearEl(tableSlot);
    if (isLoadingTable) return;
    if (viewMode !== 'both' && viewMode !== 'table') return;

    const query = searchTerm.toLowerCase().trim();
    const filteredRows =
      currentTableData?.rows.filter((row) =>
        row.some((cell) => String(cell).toLowerCase().includes(query))
      ) || [];

    const columns = currentTableData?.columns || [];

    const thead = el('thead', {}, [
      el(
        'tr',
        {},
        columns.map((col) => el('th', { text: col.replace(/_/g, ' ') }))
      ),
    ]);

    const tbody = el(
      'tbody',
      { className: 'font-mono' },
      filteredRows.length > 0
        ? filteredRows.map((row) =>
            el(
              'tr',
              {},
              row.map((cell) =>
                el('td', {
                  text:
                    typeof cell === 'number'
                      ? cell.toLocaleString(undefined, { maximumFractionDigits: 4 })
                      : String(cell),
                })
              )
            )
          )
        : [
            el('tr', {}, [
              el('td', {
                colSpan: String(columns.length || 1),
                className: 'table-empty-cell',
                text: 'No matching records found',
              }),
            ]),
          ]
    );

    tableSlot.appendChild(
      el('div', { className: 'table-wrap' }, [
        el('table', { className: 'data-table' }, [thead, tbody]),
      ])
    );
  }

  function renderContentArea() {
    clearEl(contentArea);
    if (isLoadingTable) {
      destroyChart();
      contentArea.appendChild(createSpinner('md'));
      return;
    }
    renderChartIntoSlot();
    renderTableOnly();
    contentArea.appendChild(chartSlot);
    contentArea.appendChild(tableSlot);
  }

  async function selectTable(tableName) {
    activeTable = tableName;
    searchTerm = '';
    searchInput.value = '';
    renderTabs();
    await loadTable(tableName);
  }

  async function loadTable(tableName) {
    if (tableController) {
      tableController.abort();
    }
    tableController = new AbortController();
    const reqId = ++tableRequestId;

    isLoadingTable = true;
    insightTextEl.textContent = 'Loading analysis insight...';
    renderContentArea();

    try {
      const data = await api.getStatsTable(tableName, { signal: tableController.signal });
      if (reqId !== tableRequestId || tableController.signal.aborted) return;
      currentTableData = data;
      insightTextEl.textContent = data?.insight || 'Loading analysis insight...';
      isLoadingTable = false;
      renderContentArea();
    } catch (err) {
      if (err.name === 'AbortError' || tableController.signal.aborted) return;
      console.error(`Failed to load ${tableName}`, err);
      isLoadingTable = false;
      insightTextEl.textContent = 'Failed to load analysis insight.';
      renderContentArea();
    }
  }

  async function init() {
    renderContentArea();
    try {
      const list = await api.getStatsIndex({ signal: indexController.signal });
      if (indexController.signal.aborted) return;
      tablesList = list;
      if (list.length > 0) {
        activeTable = list[0].table_name;
      }
      renderTabs();
      if (activeTable) {
        await loadTable(activeTable);
      }
    } catch (err) {
      if (err.name === 'AbortError' || indexController.signal.aborted) return;
      console.error('Failed to load EDA tables list', err);
      isLoadingTable = false;
      insightTextEl.textContent = 'Failed to load EDA tables list.';
      renderContentArea();
    }
  }

  init();

  return () => {
    indexController.abort();
    if (tableController) tableController.abort();
    destroyChart();
  };
}
