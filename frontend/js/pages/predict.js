import { el, createIcon } from '../utils.js';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function renderPredictPage(container) {
  const banner = el('div', { className: 'predict-banner' }, [
    el('div', {}, [
      el('div', { className: 'predict-badge' }, [
        createIcon('lock', { size: 12 }),
        'Coming in Project 2',
      ]),
      el('h1', { className: 'page-title', text: 'Pre-Launch Popularity Tier Predictor' }),
      el('p', { className: 'predict-desc' }, [
        'This simulator form is fully designed to plug seamlessly into the upcoming ',
        el('code', { className: 'font-mono predict-code', text: '/api/predict' }),
        ' endpoint (Stage 2: scikit-learn Pipeline with ColumnTransformer & GridSearchCV).',
      ]),
    ]),
    el('div', {}, [
      el('span', { className: 'http-501-pill font-mono', text: 'HTTP 501 Not Implemented' }),
    ]),
  ]);

  const noteBox = el('div', { className: 'predict-note-box' }, [
    createIcon('info', { size: 20, className: 'icon-accent-secondary' }),
    el('div', { className: 'space-y-1' }, [
      el('p', { className: 'predict-note-title', text: 'Zero Restructuring Guarantee:' }),
      el('p', {
        text: 'Pre-launch features (Price, Genres, Supported Platforms, Release Month, Age Rating, Achievements) are strictly isolated from post-launch outcomes (Ratings, Review Scores, Playtime). When Stage 2 is delivered, wiring this interface to the real ML model requires zero structural changes.',
      }),
    ]),
  ]);

  const monthSelect = el(
    'select',
    {
      disabled: true,
      className: 'predict-input-disabled',
      'aria-label': 'Planned Release Month',
    },
    MONTHS.map((m, idx) =>
      el('option', {
        value: String(idx + 1),
        text: m,
        selected: idx + 1 === 10,
      })
    )
  );

  const inputsGrid = el('div', { className: 'predict-inputs-grid' }, [
    el('div', {}, [
      el('label', { className: 'predict-field-label' }, [
        createIcon('dollar-sign', { size: 16, className: 'icon-success' }),
        'Proposed Launch Price (USD)',
      ]),
      el('input', {
        type: 'number',
        step: '0.01',
        value: '14.99',
        disabled: true,
        className: 'predict-input-disabled font-mono',
        'aria-label': 'Proposed Launch Price (USD)',
      }),
      el('span', {
        className: 'predict-hint',
        text: 'Tested sweet spot: $0.00 (F2P) to $29.99',
      }),
    ]),

    el('div', {}, [
      el('label', { className: 'predict-field-label' }, [
        createIcon('calendar', { size: 16, className: 'icon-accent-secondary' }),
        'Planned Release Month',
      ]),
      monthSelect,
    ]),

    el('div', {}, [
      el('label', { className: 'predict-field-label' }, [
        createIcon('tag', { size: 16, className: 'icon-accent-primary' }),
        'Primary Game Genres',
      ]),
      el('input', {
        type: 'text',
        value: 'Action;Indie',
        disabled: true,
        className: 'predict-input-disabled',
        'aria-label': 'Primary Game Genres',
      }),
      el('span', {
        className: 'predict-hint',
        text: 'Multi-hot encoded via ColumnTransformer in Stage 2',
      }),
    ]),

    el('div', {}, [
      el('label', { className: 'predict-field-label' }, [
        createIcon('monitor', { size: 16, className: 'icon-warning' }),
        'Target Platforms',
      ]),
      el('div', { className: 'predict-platforms-row' }, [
        el('label', { className: 'predict-checkbox-label' }, [
          el('input', {
            type: 'checkbox',
            checked: true,
            disabled: true,
            className: 'predict-checkbox',
          }),
          'Windows',
        ]),
        el('label', { className: 'predict-checkbox-label' }, [
          el('input', {
            type: 'checkbox',
            checked: true,
            disabled: true,
            className: 'predict-checkbox',
          }),
          'macOS',
        ]),
        el('label', { className: 'predict-checkbox-label' }, [
          el('input', {
            type: 'checkbox',
            checked: true,
            disabled: true,
            className: 'predict-checkbox',
          }),
          'Linux',
        ]),
      ]),
      el('span', {
        className: 'predict-hint predict-hint-lg',
        text: 'Cross-platform titles increase High tier probability by 2.5x',
      }),
    ]),
  ]);

  const footerRow = el('div', { className: 'predict-footer-row' }, [
    el('div', { className: 'predict-targets-note' }, [
      createIcon('sliders', { size: 16, className: 'icon-muted' }),
      'Class targets: Low (≤20k), Medium (20k-200k), High (>200k)',
    ]),
    el(
      'button',
      {
        type: 'button',
        disabled: true,
        className: 'btn-predict-disabled',
      },
      [
        createIcon('lock', { size: 16, className: 'icon-warning' }),
        'Run Inference (Coming in Stage 2)',
      ]
    ),
  ]);

  const formCard = el('div', { className: 'card predict-form-card space-y-6' }, [
    noteBox,
    inputsGrid,
    footerRow,
  ]);

  container.appendChild(
    el('div', { className: 'space-y-8 predict-container' }, [banner, formCard])
  );
}
