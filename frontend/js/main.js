import { el, clearEl, createIcon } from './utils.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderEdaExplorer } from './pages/eda.js';
import { renderGamesBrowser } from './pages/games.js';
import { renderPipelinePage } from './pages/pipeline.js';
import { renderPredictPage } from './pages/predict.js';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', render: renderDashboard },
  { id: 'eda', label: 'EDA Explorer', icon: 'bar-chart-3', render: renderEdaExplorer },
  { id: 'games', label: 'Games Browser', icon: 'gamepad-2', render: renderGamesBrowser },
  { id: 'pipeline', label: 'ETL Pipeline', icon: 'git-branch', render: renderPipelinePage },
  { id: 'predict', label: 'Predict (Stage 2)', icon: 'sparkles', render: renderPredictPage },
];

let activeTab = 'dashboard';
let currentCleanup = null;

function initShell() {
  const logoSlot = document.getElementById('brand-icon-slot');
  if (logoSlot) {
    logoSlot.appendChild(createIcon('database', { size: 20 }));
  }

  const docsIconSlot = document.getElementById('docs-icon-slot');
  if (docsIconSlot) {
    docsIconSlot.appendChild(createIcon('external-link', { size: 12 }));
  }

  const desktopNav = document.getElementById('desktop-nav');
  const mobileNav = document.getElementById('mobile-nav');

  if (desktopNav && mobileNav) {
    clearEl(desktopNav);
    clearEl(mobileNav);

    for (const item of NAV_ITEMS) {
      desktopNav.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: 'nav-btn',
            dataset: { tab: item.id },
            onClick: () => navigate(item.id),
          },
          [createIcon(item.icon, { size: 16 }), item.label]
        )
      );

      mobileNav.appendChild(
        el(
          'button',
          {
            type: 'button',
            className: 'mobile-nav-btn',
            dataset: { tab: item.id },
            onClick: () => navigate(item.id),
          },
          [createIcon(item.icon, { size: 14 }), item.label]
        )
      );
    }
  }
}

function updateNavActiveState() {
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    const isMatch = btn.dataset.tab === activeTab;
    btn.classList.toggle('active', isMatch);
    btn.setAttribute('aria-current', isMatch ? 'page' : 'false');
  });
}

function navigate(tabId) {
  const target = NAV_ITEMS.find((item) => item.id === tabId) || NAV_ITEMS[0];
  activeTab = target.id;
  updateNavActiveState();

  if (typeof currentCleanup === 'function') {
    currentCleanup();
    currentCleanup = null;
  }

  const pageRoot = document.getElementById('page-root');
  if (!pageRoot) return;
  clearEl(pageRoot);

  const cleanup = target.render(pageRoot, { navigate });
  if (typeof cleanup === 'function') {
    currentCleanup = cleanup;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initShell();
  navigate('dashboard');
});
