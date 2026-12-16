import * as d3 from 'd3';
import { nombreFinanciadorCorto, normalizaAcreedor } from './acreedores';
import { getYear, normalizarNombre } from './format';

const ORDEN_REGIONES = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];

/**
 * Fila de la API → operación con nombres de campo cómodos y texto para buscar.
 * `descripciones` ({ id: texto }) viene aparte de /api/explorar/descripciones;
 * /api/datos (el respaldo) ya trae la descripción en cada fila.
 */
export function prepararOperaciones(filas, descripciones = null) {
  return filas.map((d, i) => {
    const acreedor = d.nombre_acreedor || '—';
    const descripcion = d.descripcion || descripciones?.[d.id] || null;
    return {
      id: d.id ?? String(i),
      year: getYear(d.fecha_contratacion),
      fecha: d.fecha_contratacion ? String(d.fecha_contratacion).slice(0, 10) : null,
      ente: d.ente || '—',
      uf: d.uf || null,
      region: d['região'] || null,
      tipoEnte: d.tipo_ente || null,
      sector: d.sector || null,
      clasificacion: d.RGF_clasificacion || null,
      tipoDeuda: d.tipo_deuda || null,
      tipoAcreedor: d.tipo_acreedor || null,
      acreedor,
      acreedorCorto: normalizaAcreedor(acreedor) || nombreFinanciadorCorto(acreedor),
      garantia: d.garantia_soberana || null,
      plazo: typeof d.tiempo_prestamo === 'number' ? d.tiempo_prestamo : null,
      usd: typeof d.valor_usd === 'number' ? d.valor_usd : 0,
      divisa: d.divisa_contratacion || null,
      valor: d.valor ?? null,
      estado: d.estado || null,
      fechaFin: d.fecha_finalizacion || null,
      descripcion,
      texto: normalizarNombre([d.ente, acreedor, descripcion, d.sector, d.uf].filter(Boolean).join(' ')),
    };
  });
}

const distintos = (ops, campo) => [...new Set(ops.map(o => o[campo]).filter(Boolean))];

/** Valores posibles de cada filtro, a partir de los datos. */
export function opcionesFiltros(ops) {
  const regiones = distintos(ops, 'region');
  const years = ops.map(o => o.year).filter(y => y != null);
  return {
    years: years.length ? d3.range(d3.min(years), d3.max(years) + 1) : [],
    regiones: [...ORDEN_REGIONES.filter(r => regiones.includes(r)), ...regiones.filter(r => !ORDEN_REGIONES.includes(r)).sort()],
    ufs: distintos(ops, 'uf').sort(),
    tiposEnte: distintos(ops, 'tipoEnte').sort(),
    clasificaciones: distintos(ops, 'clasificacion').sort(),
    sectores: distintos(ops, 'sector').sort((a, b) => a.localeCompare(b, 'es')),
    acreedores: distintos(ops, 'acreedor').sort((a, b) => a.localeCompare(b, 'es')),
    garantias: distintos(ops, 'garantia').sort().reverse(),
  };
}

// Filtros (y su clave en la URL).
export const CLAVES_FILTRO = ['q', 'desde', 'hasta', 'region', 'uf', 'tipo', 'clas', 'acreedor', 'sector', 'garantia'];

export function filtrar(ops, f) {
  const q = normalizarNombre(f.q || '');
  const desde = f.desde ? Number(f.desde) : null;
  const hasta = f.hasta ? Number(f.hasta) : null;
  return ops.filter(o =>
    (!q || o.texto.includes(q)) &&
    (desde == null || (o.year != null && o.year >= desde)) &&
    (hasta == null || (o.year != null && o.year <= hasta)) &&
    (!f.region || o.region === f.region) &&
    (!f.uf || o.uf === f.uf) &&
    (!f.tipo || o.tipoEnte === f.tipo) &&
    (!f.clas || o.clasificacion === f.clas) &&
    (!f.acreedor || o.acreedor === f.acreedor) &&
    (!f.sector || o.sector === f.sector) &&
    (!f.garantia || o.garantia === f.garantia));
}

/** Indicadores del conjunto filtrado. */
export function resumen(ops) {
  const total = d3.sum(ops, o => o.usd);
  const externo = d3.sum(ops.filter(o => o.clasificacion === 'Externo'), o => o.usd);
  return {
    n: ops.length,
    total,
    mediana: ops.length ? d3.median(ops, o => o.usd) : null,
    plazoMedio: d3.mean(ops.filter(o => o.plazo != null), o => o.plazo) ?? null,
    pctExterno: total > 0 ? (100 * externo) / total : null,
  };
}

/** Monto por año, separado en Externo / Interno (y el resto, si lo hubiera). */
export function montoPorAnio(ops, years) {
  const porAnio = d3.group(ops.filter(o => o.year != null), o => o.year);
  return years.map(year => {
    const filas = porAnio.get(year) || [];
    const externo = d3.sum(filas.filter(o => o.clasificacion === 'Externo'), o => o.usd);
    const total = d3.sum(filas, o => o.usd);
    return { year, n: filas.length, Externo: externo, Interno: total - externo, total };
  });
}

/** Acreedores con más monto aprobado. */
export function topAcreedores(ops, cantidad = 10) {
  const total = d3.sum(ops, o => o.usd);
  return d3.rollups(ops, v => ({ usd: d3.sum(v, o => o.usd), n: v.length, corto: v[0].acreedorCorto }), o => o.acreedor)
    .map(([acreedor, r]) => ({ acreedor, ...r, pct: total > 0 ? (100 * r.usd) / total : 0 }))
    .sort((a, b) => b.usd - a.usd)
    .slice(0, cantidad);
}

const COLUMNAS_CSV = [
  ['id', 'ID'], ['fecha', 'Fecha de contratación'], ['ente', 'Ente'], ['uf', 'UF'], ['region', 'Región'],
  ['tipoEnte', 'Tipo de ente'], ['acreedor', 'Acreedor'], ['tipoAcreedor', 'Tipo de acreedor'],
  ['clasificacion', 'Clasificación'], ['tipoDeuda', 'Tipo de deuda'], ['sector', 'Sector'],
  ['garantia', 'Garantía soberana'], ['plazo', 'Plazo (años)'], ['usd', 'Monto (USD)'],
  ['divisa', 'Divisa'], ['valor', 'Valor original'], ['estado', 'Estado'], ['fechaFin', 'Fecha de finalización'],
  ['descripcion', 'Descripción'],
];

/**
 * CSV para Excel en español: separador ";" y coma decimal. Se omiten las
 * columnas que no vienen en los datos.
 */
export function aCSV(ops) {
  const columnas = COLUMNAS_CSV.filter(([k]) => ops.some(o => o[k] != null));
  const celda = v => {
    if (v == null) return '';
    const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v);
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lineas = [columnas.map(([, t]) => t).join(';'), ...ops.map(o => columnas.map(([k]) => celda(o[k])).join(';'))];
  return `\uFEFF${lineas.join('\r\n')}`;
}
