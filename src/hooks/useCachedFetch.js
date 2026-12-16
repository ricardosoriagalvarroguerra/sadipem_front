import { useCallback, useEffect, useState } from 'react';

// Respuestas ya recibidas y pedidos en curso, por URL, compartidos entre páginas.
const responseCache = new Map();
const inflight = new Map();

/** GET con la misma caché que el hook, para usar fuera de un componente. */
export function fetchJson(url) {
  if (responseCache.has(url)) return Promise.resolve(responseCache.get(url));
  if (!inflight.has(url)) {
    const promise = fetch(url)
      .then(response => {
        if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
        return response.json();
      })
      .then(json => {
        responseCache.set(url, json);
        return json;
      })
      .finally(() => inflight.delete(url));
    inflight.set(url, promise);
  }
  return inflight.get(url);
}

/**
 * GET con caché en memoria: cada URL se pide una sola vez por sesión, aunque
 * varias páginas o componentes la usen a la vez.
 */
export default function useCachedFetch(url, { enabled = true } = {}) {
  const cacheKey = url && enabled ? url : null;
  const [state, setState] = useState(() => ({
    key: cacheKey,
    data: cacheKey ? responseCache.get(cacheKey) ?? null : null,
    error: null,
  }));
  const [reloadIndex, setReloadIndex] = useState(0);

  useEffect(() => {
    if (!cacheKey) return undefined;
    let active = true;
    fetchJson(cacheKey).then(
      data => active && setState({ key: cacheKey, data, error: null }),
      error => active && setState({ key: cacheKey, data: null, error }),
    );
    return () => {
      active = false;
    };
  }, [cacheKey, reloadIndex]);

  const refetch = useCallback(() => {
    if (!cacheKey) return;
    responseCache.delete(cacheKey);
    setReloadIndex(index => index + 1);
  }, [cacheKey]);

  // Si cambió la URL, el estado guardado es de la anterior: no se devuelve.
  const current = state.key === cacheKey;
  const data = current ? state.data : responseCache.get(cacheKey) ?? null;
  const error = current ? state.error : null;
  return { data, error, loading: Boolean(cacheKey) && data === null && !error, refetch };
}
