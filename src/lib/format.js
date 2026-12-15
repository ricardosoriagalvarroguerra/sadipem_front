/**
 * Año de una fecha del backend ("YYYY-MM-DD..."). Se lee del texto y no con
 * `new Date()`, que interpreta la fecha en UTC: en Brasil (UTC-3) el 1 de enero
 * quedaba en el año anterior. El backend filtra con el mismo criterio (substr 1-4).
 */
export function getYear(fecha) {
  const year = Number.parseInt(String(fecha ?? '').slice(0, 4), 10);
  return Number.isNaN(year) ? null : year;
}

/** Monto en USD expresado en millones, con `digits` decimales fijos. */
export function formatMillones(usd, digits = 2) {
  return (usd / 1e6).toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapa texto que viene de la API antes de insertarlo en tooltips con `.html()`. */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => HTML_ESCAPES[c]);
}

/** Quita tildes, pasa a minúsculas y recorta: para comparar nombres de entes. */
export function normalizarNombre(nombre) {
  return (nombre || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}
