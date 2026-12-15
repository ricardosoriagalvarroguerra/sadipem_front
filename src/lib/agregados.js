import * as d3 from 'd3';
import { getYear } from './format';

const CLASIFICACIONES = ['Externo', 'Interno'];

/** Suma valor_usd por año y por clasificación (Externo/Interno). */
export function apilarPorAnio(data) {
  const porAnio = d3.rollup(
    data.filter(d => getYear(d.fecha_contratacion) !== null),
    v => ({ n: v.length, sumas: d3.rollup(v, vv => d3.sum(vv, d => d.valor_usd), d => d.RGF_clasificacion) }),
    d => getYear(d.fecha_contratacion),
  );
  return [...porAnio.keys()].sort(d3.ascending).map(year => {
    const { n, sumas } = porAnio.get(year);
    const usd = Object.fromEntries(CLASIFICACIONES.map(c => [c, sumas.get(c) || 0]));
    const total = usd.Externo + usd.Interno;
    return {
      year,
      n,
      usd,
      total,
      Externo: total > 0 ? usd.Externo / total : 0,
      Interno: total > 0 ? usd.Interno / total : 0,
    };
  });
}

