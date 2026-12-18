import { fetchJson } from '../hooks/useCachedFetch';
import { API_URL } from './config';
import { loadGeoJson } from './geo';

export const URL_EXPLORAR = `${API_URL}/api/explorar`;
export const URL_DATOS_RESUMEN = `${API_URL}/api/datos_resumen`;
export const URL_VALORES_ENTE = `${API_URL}/api/valores_ente`;
export const URL_ESTADOS = '/geojson/Estados/br_states.json';
export const URL_SUDAMERICA = '/geojson/southamerica.json';

const ignorar = () => {};

/**
 * Lo que necesita cada ruta para dibujarse. index.html ya lo precarga apenas
 * llega el HTML (mantener las dos listas iguales); acá se pide antes del
 * primer render y fetch() toma esas respuestas precargadas. Antes los datos
 * se pedían al montarse la página: con 4G eran ~0,7 s perdidos.
 */
const DATOS_POR_RUTA = {
  '/': () => [loadGeoJson(URL_SUDAMERICA)],
  '/brasil': () => [fetchJson(URL_DATOS_RESUMEN)],
  '/financiador-montos': () => [fetchJson(URL_DATOS_RESUMEN)],
  '/descripcion-mercado': () => [fetchJson(URL_DATOS_RESUMEN)],
  '/regiones-financiador': () => [fetchJson(URL_VALORES_ENTE), loadGeoJson(URL_ESTADOS)],
  '/explorar': () => [precargarExplorador()],
};

/** Pide los datos de la ruta con la que se abrió la app. */
export function precargarRuta(pathname) {
  const pedir = DATOS_POR_RUTA[pathname.replace(/\/+$/, '') || '/'];
  if (pedir) pedir().forEach(p => p?.catch?.(ignorar));
}

let exploradorIniciado = false;

/**
 * Baja el código del explorador y /api/explorar a la caché en memoria (ya
 * parseado). Se usa al entrar directo a /explorar y al pasar el mouse o el
 * foco por "Explorar datos", cuando es casi seguro que se va a abrir.
 */
export function precargarExplorador() {
  if (exploradorIniciado) return undefined;
  exploradorIniciado = true;
  import('../pages/ExplorarPage').catch(() => { exploradorIniciado = false; });
  return fetchJson(URL_EXPLORAR).catch(() => { exploradorIniciado = false; });
}

/**
 * Deja una respuesta en la caché HTTP del navegador sin parsearla: el JSON del
 * explorador pesa ~5 MB y parsearlo en cada página bloqueaba el hilo
 * principal aunque nadie abriera el explorador. Con Cache-Control
 * max-age=300 y stale-while-revalidate, al abrirlo sale de la caché.
 */
function calentarCache(url) {
  return fetch(url, { priority: 'low' })
    .then(r => (r.ok ? r.arrayBuffer() : null))
    .catch(() => null);
}

/**
 * En un momento libre, unos segundos después de abrir la app: los datos de las
 * diapositivas (para que pasar de una a otra sea inmediato) y el explorador
 * solo a la caché HTTP. No se hace con ahorro de datos ni en 2G.
 */
export function precargarEnReposo(esperaMs = 2500) {
  const conexion = navigator.connection;
  if (conexion?.saveData || /(^|-)2g$/.test(conexion?.effectiveType || '')) return () => {};
  let idle = 0;
  const timer = setTimeout(() => {
    const pedir = window.requestIdleCallback || (fn => setTimeout(fn, 1));
    idle = pedir(() => {
      fetchJson(URL_DATOS_RESUMEN).catch(ignorar);
      fetchJson(URL_VALORES_ENTE).catch(ignorar);
      loadGeoJson(URL_ESTADOS).catch(ignorar);
      if (!exploradorIniciado) {
        import('../pages/ExplorarPage').catch(ignorar);
        calentarCache(URL_EXPLORAR);
      }
    }, { timeout: 4000 });
  }, esperaMs);
  return () => {
    clearTimeout(timer);
    if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
  };
}
