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
  // Hay pocos acreedores distintos: su nombre corto se calcula una vez por nombre.
  const cortos = new Map();
  const corto = nombre => {
    if (!cortos.has(nombre)) cortos.set(nombre, normalizaAcreedor(nombre) || nombreFinanciadorCorto(nombre));
    return cortos.get(nombre);
  };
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
      acreedorCorto: corto(acreedor),
      garantia: d.garantia_soberana || null,
      plazo: typeof d.tiempo_prestamo === 'number' ? d.tiempo_prestamo : null,
      usd: typeof d.valor_usd === 'number' ? d.valor_usd : 0,
      divisa: d.divisa_contratacion || null,
      valor: d.valor ?? null,
      estado: d.estado || null,
      fechaFin: d.fecha_finalizacion || null,
      descripcion,
    };
  });
}

// Texto normalizado para buscar. Se arma recién cuando alguien busca (y una
// sola vez por operación): la mayoría de las visitas no usa la búsqueda.
const textos = new WeakMap();
function textoDe(o) {
  let texto = textos.get(o);
  if (texto === undefined) {
    texto = normalizarNombre([o.ente, o.acreedor, o.descripcion, o.sector, o.uf].filter(Boolean).join(' '));
    textos.set(o, texto);
  }
  return texto;
}

const compararEs = new Intl.Collator('es').compare;
const CAMPOS_OPCIONES = ['region', 'uf', 'tipoEnte', 'clasificacion', 'sector', 'acreedor', 'garantia'];

/** Valores posibles de cada filtro, a partir de los datos (en una sola pasada). */
export function opcionesFiltros(ops) {
  const vistos = Object.fromEntries(CAMPOS_OPCIONES.map(c => [c, new Set()]));
  let min = Infinity;
  let max = -Infinity;
  for (const o of ops) {
    for (const c of CAMPOS_OPCIONES) if (o[c]) vistos[c].add(o[c]);
    if (o.year != null) {
      if (o.year < min) min = o.year;
      if (o.year > max) max = o.year;
    }
  }
  const lista = c => [...vistos[c]];
  const regiones = lista('region');
  return {
    years: min <= max ? d3.range(min, max + 1) : [],
    regiones: [...ORDEN_REGIONES.filter(r => vistos.region.has(r)), ...regiones.filter(r => !ORDEN_REGIONES.includes(r)).sort()],
    ufs: lista('uf').sort(),
    tiposEnte: lista('tipoEnte').sort(),
    clasificaciones: lista('clasificacion').sort(),
    sectores: lista('sector').sort(compararEs),
    acreedores: lista('acreedor').sort(compararEs),
    garantias: lista('garantia').sort().reverse(),
  };
}

// Filtros (y su clave en la URL).
export const CLAVES_FILTRO = ['q', 'desde', 'hasta', 'region', 'uf', 'tipo', 'clas', 'acreedor', 'sector', 'garantia'];

export function filtrar(ops, f) {
  const q = normalizarNombre(f.q || '');
  const desde = f.desde ? Number(f.desde) : null;
  const hasta = f.hasta ? Number(f.hasta) : null;
  return ops.filter(o =>
    (!q || textoDe(o).includes(q)) &&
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
  const porAnio = new Map(years.map(year => [year, { year, n: 0, Externo: 0, Interno: 0, total: 0 }]));
  for (const o of ops) {
    const fila = porAnio.get(o.year);
    if (!fila) continue;
    fila.n += 1;
    fila.total += o.usd;
    if (o.clasificacion === 'Externo') fila.Externo += o.usd;
    else fila.Interno += o.usd;
  }
  return [...porAnio.values()];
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
