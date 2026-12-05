import { API_BASE } from './config.js';

async function fetchJson(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`API error (${res.status}): ${errorText || res.statusText}`);
  }
  return res.json();
}

export const api = {
  getHealth: (options) => fetchJson(`${API_BASE}/health`, options),

  getStatsIndex: (options) => fetchJson(`${API_BASE}/stats`, options),

  getStatsTable: (tableName, options) =>
    fetchJson(`${API_BASE}/stats/${encodeURIComponent(tableName)}`, options),

  getGames: (params = {}, options) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.genre) query.set('genre', params.genre);
    if (params.tier) query.set('tier', params.tier);
    if (params.page) query.set('page', String(params.page));
    if (params.page_size) query.set('page_size', String(params.page_size));
    return fetchJson(`${API_BASE}/games?${query.toString()}`, options);
  },

  getGameDetail: (appid, options) =>
    fetchJson(`${API_BASE}/games/${encodeURIComponent(appid)}`, options),

  getGenres: (options) => fetchJson(`${API_BASE}/games/genres`, options),

  getRejected: (options) => fetchJson(`${API_BASE}/rejected`, options),

  runPipeline: (apiKey, source = 'csv') =>
    fetchJson(`${API_BASE}/pipeline/run?source=${encodeURIComponent(source)}`, {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
      },
    }),
};
