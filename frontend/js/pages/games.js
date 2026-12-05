import { api } from '../api.js';
import {
  el,
  clearEl,
  createIcon,
  createSpinner,
  getTierBadgeClass,
} from '../utils.js';

export function renderGamesBrowser(container) {
  const genresController = new AbortController();
  let gamesController = null;
  let gamesRequestId = 0;
  let detailController = null;
  let detailRequestId = 0;

  let search = '';
  let selectedGenre = '';
  let selectedTier = '';
  let page = 1;
  const pageSize = 15;
  let selectedAppid = null;

  // Build static Filter Bar so search input keeps focus on every keystroke
  const searchInput = el('input', {
    type: 'text',
    placeholder: 'Search game, developer, publisher...',
    className: 'input-control input-with-icon',
    onInput: (e) => {
      search = e.target.value;
      page = 1;
      updateClearBtn();
      fetchGames();
    },
  });

  const genreSelect = el(
    'select',
    {
      className: 'select-control',
      'aria-label': 'Filter by genre',
      onChange: (e) => {
        selectedGenre = e.target.value;
        page = 1;
        updateClearBtn();
        fetchGames();
      },
    },
    [el('option', { value: '', text: 'All Genres' })]
  );

  const tierSelect = el(
    'select',
    {
      className: 'select-control',
      'aria-label': 'Filter by popularity tier',
      onChange: (e) => {
        selectedTier = e.target.value;
        page = 1;
        updateClearBtn();
        fetchGames();
      },
    },
    [
      el('option', { value: '', text: 'All Popularity Tiers' }),
      el('option', { value: 'Low', text: 'Low (≤ 20,000)' }),
      el('option', { value: 'Medium', text: 'Medium (20k - 200k)' }),
      el('option', { value: 'High', text: 'High (> 200,000)' }),
    ]
  );

  const clearFiltersBtn = el('button', {
    type: 'button',
    className: 'btn-clear-filters',
    text: 'Clear filters',
    style: 'display: none;',
    onClick: () => {
      search = '';
      selectedGenre = '';
      selectedTier = '';
      page = 1;
      searchInput.value = '';
      genreSelect.value = '';
      tierSelect.value = '';
      updateClearBtn();
      fetchGames();
    },
  });

  function updateClearBtn() {
    const hasFilters = Boolean(search || selectedGenre || selectedTier);
    clearFiltersBtn.style.display = hasFilters ? 'inline-block' : 'none';
  }

  const tableCard = el('div', { className: 'card table-card-wrap' });
  const drawerRoot = el('div');

  const pageEl = el('div', { className: 'space-y-6' }, [
    el('div', {}, [
      el('h1', { className: 'page-title', text: 'Games Catalog Browser' }),
      el('p', {
        className: 'page-subtitle',
        text: 'Paginated exploration of validated games in the database with search and multi-criteria filters.',
      }),
    ]),
    el('div', { className: 'card games-filter-bar' }, [
      el('div', { className: 'input-search-wrap games-search-wrap' }, [
        el('span', { className: 'input-search-icon' }, [
          createIcon('search', { size: 16 }),
        ]),
        searchInput,
      ]),
      el('div', { className: 'games-dropdowns' }, [
        genreSelect,
        tierSelect,
        clearFiltersBtn,
      ]),
    ]),
    tableCard,
    drawerRoot,
  ]);

  container.appendChild(pageEl);

  function renderTableLoading() {
    clearEl(tableCard);
    tableCard.appendChild(createSpinner('lg'));
  }

  function renderGamesTable(gamesData) {
    clearEl(tableCard);

    const headers = [
      'App ID',
      'Title',
      'Year',
      'Price',
      'Popularity Tier',
      'Estimated Owners',
      'Review Score',
      'Genres',
      'Action',
    ];

    const thead = el('thead', {}, [
      el(
        'tr',
        {},
        headers.map((h, i) =>
          el('th', {
            className: i === headers.length - 1 ? 'text-right' : '',
            text: h,
          })
        )
      ),
    ]);

    const items = gamesData?.items || [];
    const tbody = el(
      'tbody',
      {},
      items.length > 0
        ? items.map((game) =>
            el(
              'tr',
              {
                onClick: () => openDetail(game.appid),
              },
              [
                el('td', { className: 'font-mono cell-muted', text: `#${game.appid}` }),
                el('td', { className: 'cell-title truncate-cell', text: game.name }),
                el('td', {
                  className: 'cell-muted',
                  text: game.release_year ? String(game.release_year) : 'N/A',
                }),
                el('td', {}, [
                  game.is_free
                    ? el('span', { className: 'cell-free', text: 'Free' })
                    : el('span', { text: `$${game.price.toFixed(2)}` }),
                ]),
                el('td', {}, [
                  el('span', {
                    className: `tier-badge ${getTierBadgeClass(game.popularity_tier)}`,
                    text: game.popularity_tier,
                  }),
                ]),
                el('td', { className: 'font-mono cell-muted', text: game.owners }),
                el('td', {}, [
                  el('div', { className: 'review-score-cell' }, [
                    createIcon('star', {
                      size: 14,
                      className: 'icon-warning',
                      fill: 'currentColor',
                    }),
                    el('span', { text: `${(game.review_score * 100).toFixed(0)}%` }),
                  ]),
                ]),
                el('td', {
                  className: 'cell-muted truncate-cell',
                  text: game.genres || 'N/A',
                }),
                el('td', { className: 'text-right' }, [
                  el('button', {
                    type: 'button',
                    className: 'btn-inspect',
                    text: 'Inspect',
                    onClick: (e) => {
                      e.stopPropagation();
                      openDetail(game.appid);
                    },
                  }),
                ]),
              ]
            )
          )
        : [
            el('tr', {}, [
              el('td', {
                colSpan: '9',
                className: 'table-empty-cell-lg',
                text: 'No games match your criteria',
              }),
            ]),
          ]
    );

    tableCard.appendChild(
      el('div', { className: 'table-wrap', style: 'border: none; border-radius: 0;' }, [
        el('table', { className: 'data-table data-table-games' }, [thead, tbody]),
      ])
    );

    if (gamesData && gamesData.total_pages > 1) {
      const startIdx = (page - 1) * pageSize + 1;
      const endIdx = Math.min(page * pageSize, gamesData.total);

      tableCard.appendChild(
        el('div', { className: 'pagination-bar' }, [
          el('div', {}, [
            'Showing ',
            el('span', { className: 'pagination-strong', text: String(startIdx) }),
            ' to ',
            el('span', { className: 'pagination-strong', text: String(endIdx) }),
            ' of ',
            el('span', { className: 'pagination-strong', text: String(gamesData.total) }),
            ' titles',
          ]),
          el('div', { className: 'pagination-controls' }, [
            el(
              'button',
              {
                type: 'button',
                className: 'pagination-btn',
                disabled: page <= 1,
                'aria-label': 'Previous page',
                onClick: () => {
                  page = Math.max(1, page - 1);
                  fetchGames();
                },
              },
              [createIcon('chevron-left', { size: 16 })]
            ),
            el('span', {
              className: 'pagination-page-label',
              text: `Page ${page} of ${gamesData.total_pages}`,
            }),
            el(
              'button',
              {
                type: 'button',
                className: 'pagination-btn',
                disabled: page >= gamesData.total_pages,
                'aria-label': 'Next page',
                onClick: () => {
                  page = Math.min(gamesData.total_pages, page + 1);
                  fetchGames();
                },
              },
              [createIcon('chevron-right', { size: 16 })]
            ),
          ]),
        ])
      );
    }
  }

  function buildDrawerRow(label, value) {
    return el('div', { className: 'drawer-row' }, [
      el('span', { className: 'drawer-row-label', text: label }),
      el('span', { className: 'drawer-row-val', text: value }),
    ]);
  }

  function renderDrawer({ loading, detailGame }) {
    clearEl(drawerRoot);
    if (selectedAppid === null) return;

    const header = el('div', { className: 'drawer-header' }, [
      el('div', {}, [
        el('span', { className: 'font-mono drawer-appid', text: `AppID: ${selectedAppid}` }),
        el('h2', {
          className: 'drawer-title',
          text: detailGame?.name || 'Loading Game...',
        }),
      ]),
      el(
        'button',
        {
          type: 'button',
          className: 'drawer-close-btn',
          'aria-label': 'Close detail drawer',
          onClick: closeDetail,
        },
        [createIcon('x', { size: 20 })]
      ),
    ]);

    let bodyNode;
    if (loading || !detailGame) {
      bodyNode = createSpinner('md');
    } else {
      bodyNode = el('div', { className: 'drawer-body space-y-6' }, [
        el('div', { className: 'drawer-meta-grid' }, [
          el('div', { className: 'drawer-meta-box' }, [
            el('span', { className: 'drawer-meta-label', text: 'Popularity Tier' }),
            el('span', {
              className: `tier-badge tier-badge-lg ${getTierBadgeClass(detailGame.popularity_tier)}`,
              text: detailGame.popularity_tier,
            }),
          ]),
          el('div', { className: 'drawer-meta-box' }, [
            el('span', { className: 'drawer-meta-label', text: 'Price' }),
            el('span', {
              className: 'drawer-meta-price',
              text: detailGame.is_free ? 'Free to Play' : `$${detailGame.price.toFixed(2)}`,
            }),
          ]),
        ]),

        el('div', {}, [
          el('h3', {
            className: 'drawer-section-heading',
            text: 'Pre-Launch Predictor Features (Stage 2/3 Inputs)',
          }),
          el('div', { className: 'drawer-features-box space-y-2.5' }, [
            buildDrawerRow(
              'Release Date',
              `${detailGame.release_date || 'N/A'} (Month: ${detailGame.release_month})`
            ),
            buildDrawerRow('Developer', detailGame.developer || 'N/A'),
            buildDrawerRow('Publisher', detailGame.publisher || 'N/A'),
            buildDrawerRow('Supported Platforms', detailGame.platforms || 'N/A'),
            buildDrawerRow(
              'Required Age / Achievements',
              `Age: ${detailGame.required_age}+ | Achievements: ${detailGame.achievements}`
            ),
            buildDrawerRow('Genres', detailGame.genres || 'N/A'),
          ]),
        ]),

        el('div', {}, [
          el('div', { className: 'drawer-leakage-heading' }, [
            createIcon('star', { size: 14 }),
            'Post-Launch Outcomes (Data Leakage - Excluded from ML)',
          ]),
          el('div', { className: 'drawer-leakage-box space-y-2' }, [
            el('div', { className: 'drawer-leakage-row' }, [
              el('span', { className: 'drawer-row-label', text: 'Estimated Owners' }),
              el('span', {
                className: 'font-mono drawer-row-val',
                text: `${detailGame.owners} (Mid: ${detailGame.owners_mid.toLocaleString()})`,
              }),
            ]),
            el('div', { className: 'drawer-leakage-row' }, [
              el('span', { className: 'drawer-row-label', text: 'Ratings Ratio' }),
              el('span', {
                className: 'drawer-ratings-positive',
                text: `${detailGame.positive_ratings.toLocaleString()} 👍 / ${detailGame.negative_ratings.toLocaleString()} 👎 (${(detailGame.review_score * 100).toFixed(1)}%)`,
              }),
            ]),
            el('div', { className: 'drawer-leakage-row' }, [
              el('span', { className: 'drawer-row-label', text: 'Average Forever Playtime' }),
              el('span', {
                className: 'drawer-row-val',
                text: `${detailGame.average_playtime} mins (Median: ${detailGame.median_playtime} mins)`,
              }),
            ]),
          ]),
        ]),

        el('div', {}, [
          el(
            'a',
            {
              href: `https://store.steampowered.com/app/${detailGame.appid}`,
              target: '_blank',
              rel: 'noreferrer',
              className: 'drawer-steam-link',
            },
            ['Open on Steam Store', createIcon('external-link', { size: 16 })]
          ),
        ]),
      ]);
    }

    const panel = el('div', { className: 'drawer-panel space-y-6' }, [header, bodyNode]);
    const backdrop = el(
      'div',
      {
        className: 'drawer-backdrop',
        onClick: (e) => {
          if (e.target === backdrop) closeDetail();
        },
      },
      [panel]
    );

    drawerRoot.appendChild(backdrop);
  }

  async function openDetail(appid) {
    selectedAppid = appid;
    if (detailController) {
      detailController.abort();
    }
    detailController = new AbortController();
    const reqId = ++detailRequestId;

    renderDrawer({ loading: true, detailGame: null });
    try {
      const detail = await api.getGameDetail(appid, { signal: detailController.signal });
      if (reqId !== detailRequestId || detailController.signal.aborted) return;
      renderDrawer({ loading: false, detailGame: detail });
    } catch (err) {
      if (err.name === 'AbortError' || detailController.signal.aborted) return;
      console.error('Failed to load game detail', err);
      renderDrawer({ loading: false, detailGame: null });
    }
  }

  function closeDetail() {
    if (detailController) {
      detailController.abort();
      detailController = null;
    }
    detailRequestId++;
    selectedAppid = null;
    clearEl(drawerRoot);
  }

  async function loadGenres() {
    try {
      const list = await api.getGenres({ signal: genresController.signal });
      if (genresController.signal.aborted) return;
      for (const g of list) {
        genreSelect.appendChild(el('option', { value: g, text: g }));
      }
    } catch (err) {
      if (err.name === 'AbortError' || genresController.signal.aborted) return;
      console.error('Failed to load genres', err);
    }
  }

  async function fetchGames() {
    if (gamesController) {
      gamesController.abort();
    }
    gamesController = new AbortController();
    const reqId = ++gamesRequestId;

    renderTableLoading();
    try {
      const res = await api.getGames(
        {
          search: search.trim() || undefined,
          genre: selectedGenre || undefined,
          tier: selectedTier || undefined,
          page,
          page_size: pageSize,
        },
        { signal: gamesController.signal }
      );
      if (reqId !== gamesRequestId || gamesController.signal.aborted) return;
      renderGamesTable(res);
    } catch (err) {
      if (err.name === 'AbortError' || gamesController.signal.aborted) return;
      console.error('Failed to load games', err);
      renderGamesTable(null);
    }
  }

  loadGenres();
  fetchGames();

  return () => {
    genresController.abort();
    if (gamesController) gamesController.abort();
    if (detailController) detailController.abort();
  };
}
