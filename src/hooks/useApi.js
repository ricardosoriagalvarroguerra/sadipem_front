import { API_URL } from '../lib/config';
import useCachedFetch from './useCachedFetch';

const SIN_DATOS = [];

function useLista(path) {
  const { data, loading, error } = useCachedFetch(`${API_URL}${path}`);
  return { data: Array.isArray(data) ? data : SIN_DATOS, loading, error };
}

/** Operaciones de /api/datos (el backend devuelve 2018–2024). */
export function useDatos() {
  return useLista('/api/datos');
}

/** Totales por ente con top financiadores y sectores (/api/valores_ente). */
export function useValoresEnte() {
  return useLista('/api/valores_ente');
}
