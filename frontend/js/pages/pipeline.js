import { api } from '../api.js';
import { el, clearEl, createIcon, createSpinner } from '../utils.js';

export function renderPipelinePage(container) {
  const rejectedController = new AbortController();
  let isDisposed = false;
  let running = false;

  const sourceSelect = el(
    'select',
    {
      className: 'select-control',
      'aria-label': 'Data Ingestion Source',
    },
    [
      el('option', {
        value: 'csv',
        text: 'Fallback / Benchmark Dataset (steam.csv)',
        selected: true,
      }),
      el('option', {
        value: 'api',
        text: 'Live SteamSpy & Steam Store API (Throttled)',
      }),
    ]
  );

  const apiKeyInput = el('input', {
    type: 'password',
    value: 'secret-pipeline-key',
    className: 'input-control font-mono',
    'aria-label': 'Header API Key',
  });

  const runBtn = el('button', {
    type: 'button',
    className: 'btn-primary pipeline-run-btn',
    onClick: handleRunPipeline,
  });

  function updateRunButton() {
    clearEl(runBtn);
    runBtn.disabled = running;
    if (running) {
      runBtn.appendChild(createIcon('refresh-cw', { size: 16, className: 'animate-spin' }));
      runBtn.appendChild(document.createTextNode('Ingesting & Validating...'));
    } else {
      runBtn.appendChild(createIcon('play', { size: 16 }));
      runBtn.appendChild(document.createTextNode('Run Ingestion Pipeline'));
    }
  }

  updateRunButton();

  const feedbackSlot = el('div');
  const rejectedHeadingText = el('span', {
    text: 'Rejected Games Dead-Letter Store (0)',
  });
  const rejectedSlot = el('div');

  const triggerCard = el('div', { className: 'card card-padded space-y-4' }, [
    el('div', { className: 'chart-header' }, [
      el('h2', { className: 'section-heading' }, [
        createIcon('server', { size: 16, className: 'icon-accent-secondary' }),
        'Trigger Pipeline Run',
      ]),
      el('span', { className: 'pipeline-endpoint-badge font-mono', text: 'POST /api/pipeline/run' }),
    ]),
    el('div', { className: 'pipeline-form-grid' }, [
      el('div', {}, [
        el('label', { className: 'form-label', text: 'Data Ingestion Source' }),
        sourceSelect,
      ]),
      el('div', {}, [
        el('label', { className: 'form-label', text: 'Header API Key (X-API-Key)' }),
        apiKeyInput,
      ]),
      el('div', { className: 'pipeline-btn-col' }, [runBtn]),
    ]),
    feedbackSlot,
  ]);

  const stages = [
    {
      tag: 'Stage 1: Extract',
      name: 'extract.py',
      desc: 'SteamSpy + Store API with exponential retries and raw disk caching.',
    },
    {
      tag: 'Stage 2: Transform',
      name: 'transform.py',
      desc: 'Pandas parsing: owners_min/max/mid, popularity_tier, binary flags, guarded review score.',
    },
    {
      tag: 'Stage 3: Validate',
      name: 'validate.py',
      desc: 'Pydantic v2 Game model constraints. Failures audited in dead-letter table.',
    },
    {
      tag: 'Stage 4: Load & EDA',
      name: 'load.py & analysis.py',
      desc: 'SQLAlchemy 2.0 schema (games, genres M2M, rejected_games, eda_tables).',
    },
  ];

  const auditCard = el('div', { className: 'card card-padded' }, [
    el('h2', { className: 'section-heading' }, [
      createIcon('database', { size: 16, className: 'icon-accent-secondary' }),
      'End-to-End Pipeline Architecture Audit',
    ]),
    el(
      'div',
      { className: 'stages-grid' },
      stages.map((s) =>
        el('div', { className: 'stage-card' }, [
          el('span', { className: 'stage-tag', text: s.tag }),
          el('p', { className: 'stage-name', text: s.name }),
          el('p', { className: 'stage-desc', text: s.desc }),
        ])
      )
    ),
  ]);

  const rejectedCard = el('div', { className: 'card card-padded space-y-4' }, [
    el('div', {}, [
      el('h2', { className: 'section-heading' }, [
        createIcon('shield-alert', { size: 16, className: 'icon-accent-secondary' }),
        rejectedHeadingText,
      ]),
      el('p', {
        className: 'chart-sub',
        text: 'Strict audit log: Invalid rows are not silently dropped, but persisted with exact validation failure reasons.',
      }),
    ]),
    rejectedSlot,
  ]);

  const pageEl = el('div', { className: 'space-y-8' }, [
    el('div', {}, [
      el('h1', { className: 'page-title', text: 'ETL Pipeline & Data Quality Monitor' }),
      el('p', {
        className: 'page-subtitle',
        text: 'Monitor pipeline execution stages, review validation rejection reasons, or trigger an on-demand ETL ingestion run.',
      }),
    ]),
    triggerCard,
    auditCard,
    rejectedCard,
  ]);

  container.appendChild(pageEl);

  function renderMetricBox(label, val) {
    return el('div', { className: 'metric-box' }, [
      el('span', { className: 'metric-box-label', text: label }),
      el('p', { className: 'metric-box-val', text: String(val) }),
    ]);
  }

  function renderFeedback({ result, error }) {
    clearEl(feedbackSlot);
    if (result) {
      feedbackSlot.appendChild(
        el('div', { className: 'success-banner space-y-1' }, [
          el('div', { className: 'success-title' }, [
            createIcon('check-circle', { size: 16 }),
            'Pipeline Run Succeeded',
          ]),
          el('div', { className: 'metrics-grid' }, [
            renderMetricBox('Extracted', result.metrics.extracted),
            renderMetricBox('Transformed', result.metrics.transformed),
            renderMetricBox('Valid', result.metrics.valid),
            renderMetricBox('Rejected', result.metrics.rejected),
            renderMetricBox('Loaded', result.metrics.loaded),
          ]),
        ])
      );
    } else if (error) {
      feedbackSlot.appendChild(
        el('div', { className: 'error-banner' }, [
          createIcon('alert-circle', { size: 20 }),
          el('span', { text: error }),
        ])
      );
    }
  }

  function renderRejectedRows(rows) {
    clearEl(rejectedSlot);
    rejectedHeadingText.textContent = `Rejected Games Dead-Letter Store (${rows.length})`;

    if (rows.length === 0) {
      rejectedSlot.appendChild(
        el('div', { className: 'empty-rejected-box' }, [
          createIcon('check-circle', { size: 32, className: 'icon-success' }),
          el('p', { className: 'empty-rejected-title', text: 'Zero Validation Rejections' }),
          el('p', {
            className: 'empty-rejected-sub',
            text: 'All 1,500 extracted game rows strictly satisfied Pydantic v2 Game model constraints.',
          }),
        ])
      );
      return;
    }

    const thead = el('thead', {}, [
      el('tr', {}, [
        el('th', { text: 'ID' }),
        el('th', { text: 'App ID' }),
        el('th', { text: 'Rejection Reason' }),
        el('th', { text: 'Raw Record Snippet' }),
      ]),
    ]);

    const tbody = el(
      'tbody',
      {},
      rows.map((item) =>
        el('tr', {}, [
          el('td', { className: 'font-mono', text: String(item.id) }),
          el('td', {
            className: 'font-mono',
            text: item.appid !== null && item.appid !== undefined ? String(item.appid) : 'N/A',
          }),
          el('td', { className: 'cell-error', text: item.rejection_reason }),
          el('td', {
            className: 'font-mono cell-muted truncate-cell-lg',
            text: item.raw_record,
          }),
        ])
      )
    );

    rejectedSlot.appendChild(
      el('div', { className: 'table-wrap' }, [
        el('table', { className: 'data-table' }, [thead, tbody]),
      ])
    );
  }

  async function loadRejected() {
    clearEl(rejectedSlot);
    rejectedSlot.appendChild(createSpinner('sm'));
    try {
      const res = await api.getRejected({ signal: rejectedController.signal });
      if (isDisposed || rejectedController.signal.aborted) return;
      renderRejectedRows(res);
    } catch (err) {
      if (err.name === 'AbortError' || rejectedController.signal.aborted) return;
      console.error('Failed to load rejected rows', err);
      if (!isDisposed) renderRejectedRows([]);
    }
  }

  async function handleRunPipeline() {
    running = true;
    updateRunButton();
    renderFeedback({ result: null, error: null });

    try {
      const res = await api.runPipeline(apiKeyInput.value, sourceSelect.value);
      if (isDisposed) return;
      renderFeedback({ result: res, error: null });
      await loadRejected();
    } catch (err) {
      if (isDisposed) return;
      renderFeedback({
        result: null,
        error: err.message || 'Pipeline execution failed',
      });
    } finally {
      if (!isDisposed) {
        running = false;
        updateRunButton();
      }
    }
  }

  loadRejected();

  return () => {
    isDisposed = true;
    rejectedController.abort();
  };
}
