import * as d3 from 'd3';
import { normalizaAcreedor } from './acreedores';
import { getYear } from './format';

/**
 * Operaciones por acreedor para el box plot (municipios con garantía soberana).
 * Nota: el código original llevaba los plazos menores a 14 años a 14 y luego
 * filtraba "≥ 14", así que en la práctica entran todos los plazos conocidos.
 * Se mantiene ese criterio para no cambiar el gráfico.
 */
export function operacionesPorAcreedor(datos, acreedores) {
  return datos
    .filter(d => d.tipo_ente === 'Município' && d.garantia_soberana === 'Si' && typeof d.tiempo_prestamo === 'number')
    .map(d => ({
      id: d.id,
      ente: d.ente,
      acreedor: normalizaAcreedor(d.nombre_acreedor),
      millones: (d.valor_usd || 0) / 1e6,
      plazo: d.tiempo_prestamo,
      year: getYear(d.fecha_contratacion),
    }))
    .filter(d => acreedores.includes(d.acreedor) && d.millones > 0);
}

/**
 * Cuartiles por acreedor. Los atípicos (fuera de 1,5×IQR) se separan y el
 * resto de las estadísticas se calcula sobre los valores no atípicos.
 */
export function estadisticasBoxplot(operaciones, acreedores) {
  const porAcreedor = d3.group(operaciones, d => d.acreedor);
  return acreedores.map(acreedor => {
    const ops = (porAcreedor.get(acreedor) || []).slice().sort((a, b) => a.millones - b.millones);
    const valores = ops.map(o => o.millones);
    if (!valores.length) return { acreedor, ops, stats: null, outliers: [] };
    const q1All = d3.quantile(valores, 0.25);
    const q3All = d3.quantile(valores, 0.75);
    const iqr = q3All - q1All;
    const bajo = q1All - 1.5 * iqr;
    const alto = q3All + 1.5 * iqr;
    const inliers = valores.filter(v => v >= bajo && v <= alto);
    return {
      acreedor,
      ops,
      outliers: ops.filter(o => o.millones < bajo || o.millones > alto),
      stats: {
        n: valores.length,
        min: d3.min(inliers),
        q1: d3.quantile(inliers, 0.25),
        median: d3.quantile(inliers, 0.5),
        q3: d3.quantile(inliers, 0.75),
        max: d3.max(inliers),
      },
    };
  });
}
