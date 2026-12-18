import { API_URL } from '../lib/config';
import { URL_DATOS_RESUMEN, URL_EXPLORAR, URL_VALORES_ENTE } from '../lib/precarga';
import useCachedFetch, { fetchJson } from './useCachedFetch';

const SIN_DATOS = [];

function lista(respuesta) {
  return { data: Array.isArray(respuesta.data) ? respuesta.data : SIN_DATOS, loading: respuesta.loading, error: respuesta.error };
}

/**
 * Operaciones (2018–2024). Usa /api/datos_resumen, que trae solo las 9
 * columnas que usa el front (id, tipo_ente, ente, RGF_clasificacion,
 * nombre_acreedor, fecha_contratacion, garantia_soberana, tiempo_prestamo,
 * valor_usd) y pesa ~7 veces menos que /api/datos. Si esa ruta falla (por
 * ejemplo, un backend sin ella), pide /api/datos completo.
 */
export function useDatos() {
  const resumen = useCachedFetch(URL_DATOS_RESUMEN);
  const completo = useCachedFetch(`${API_URL}/api/datos`, { enabled: Boolean(resumen.error) });
  return lista(resumen.error ? completo : resumen);
}

/** Totales por ente con top financiadores y sectores (/api/valores_ente). */
export function useValoresEnte() {
  return lista(useCachedFetch(URL_VALORES_ENTE));
}

/**
 * Operaciones para el explorador. Usa /api/explorar (todas las operaciones,
 * con las columnas útiles para explorar) y, si esa ruta falla o todavía no
 * existe, /api/datos (2018–2024, todas las columnas).
 */
export function useDatosExplorar() {
  const explorar = useCachedFetch(URL_EXPLORAR);
  const completo = useCachedFetch(`${API_URL}/api/datos`, { enabled: Boolean(explorar.error) });
  return lista(explorar.error ? completo : explorar);
}

const URL_DESCRIPCIONES = `${API_URL}/api/explorar/descripciones`;

/**
 * Descripciones de las operaciones ({ id: texto }), aparte porque pesan más
 * que el resto de las columnas juntas. Solo se piden cuando `enabled`.
 */
export function useDescripciones(enabled) {
  const { data, loading, error } = useCachedFetch(URL_DESCRIPCIONES, { enabled });
  return { data: data && typeof data === 'object' && !Array.isArray(data) ? data : null, loading, error };
}

/** Lo mismo, como promesa (para la descarga CSV). Si falla, devuelve null. */
export function cargarDescripciones() {
  return fetchJson(URL_DESCRIPCIONES).catch(() => null);
}
