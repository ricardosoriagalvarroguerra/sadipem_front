import { fetchJson } from '../hooks/useCachedFetch';
import { API_URL } from './config';

export const URL_EXPLORAR = `${API_URL}/api/explorar`;

let iniciada = false;

/**
 * Empieza a bajar el código del explorador y /api/explorar, sin esperar a que
 * el usuario entre. La respuesta queda en la misma caché que usa la página,
 * así que al abrir /explorar los datos ya están. Se hace una sola vez.
 */
export function precargarExplorador() {
  if (iniciada) return;
  iniciada = true;
  import('../pages/ExplorarPage').catch(() => { iniciada = false; });
  fetchJson(URL_EXPLORAR).catch(() => { iniciada = false; });
}

/**
 * Precarga en un momento libre del navegador, unos segundos después de abrir
 * la app. No lo hace si el usuario pidió ahorrar datos o la conexión es muy
 * lenta (son ~0,5 MB comprimidos).
 */
export function precargarExploradorEnReposo(esperaMs = 2500) {
  const conexion = navigator.connection;
  if (conexion?.saveData || /(^|-)2g$/.test(conexion?.effectiveType || '')) return () => {};
  let idle = 0;
  const timer = setTimeout(() => {
    const pedir = window.requestIdleCallback || (fn => setTimeout(fn, 1));
    idle = pedir(() => precargarExplorador(), { timeout: 4000 });
  }, esperaMs);
  return () => {
    clearTimeout(timer);
    if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
  };
}
