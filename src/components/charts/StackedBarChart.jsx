import * as d3 from 'd3';
import { useEffect, useRef } from 'react';
import useElementWidth from '../../hooks/useElementWidth';
import { getYear } from '../../lib/format';

const CLASIFICACIONES = ['Externo', 'Interno'];
const Y_TICKS = [2010, 2012, 2014, 2016, 2018, 2020, 2022, 2024];
const X_TICKS = [0, 0.2, 0.4, 0.6, 0.8, 1];
const X_TICKS_ANGOSTO = [0, 0.5, 1]; // en móvil los seis rótulos se enciman
const REF_LINES = [0.2, 0.4, 0.6, 0.8];
const GAP_ENTRE_GRAFICOS = 8;

/** Suma valor_usd por año y por clasificación (Externo/Interno). */
function apilarPorAnio(data) {
  const porAnio = d3.rollup(
    data.filter(d => getYear(d.fecha_contratacion) !== null),
    v => d3.rollup(v, vv => d3.sum(vv, d => d.valor_usd), d => d.RGF_clasificacion),
    d => getYear(d.fecha_contratacion),
  );
  const years = [...porAnio.keys()].sort(d3.ascending);
  const filas = years.map(year => {
    const sumas = porAnio.get(year);
    const total = d3.sum(CLASIFICACIONES, c => sumas.get(c) || 0);
    const fila = { year, usd: {} };
    for (const c of CLASIFICACIONES) {
      fila.usd[c] = sumas.get(c) || 0;
      fila[c] = total > 0 ? fila.usd[c] / total : 0;
    }
    return fila;
  });
  return { years, filas };
}

/**
 * Barras horizontales apiladas al 100% (Externo vs Interno) por año.
 * Ocupa el ancho disponible hasta `maxWidth`: antes el SVG medía 600 px fijos y,
 * al no caber, se recortaba (en móvil se perdía la mitad de cada barra).
 */
export default function StackedBarChart({
  data,
  maxWidth = 600,
  height = 240,
  colorMap,
  showXAxis = true,
  showXAxisTicksOnly = false,
  extendRefLinesDown = false,
}) {
  const ref = useRef(null);
  const [containerRef, width] = useElementWidth();

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();
    if (!data || data.length === 0 || width === 0) return undefined;

    const { years, filas } = apilarPorAnio(data);
    const series = d3.stack().keys(CLASIFICACIONES)(filas);
    const x = d3.scaleLinear().domain([0, 1]).range([80, width - 20]);
    const y = d3.scaleBand().domain(years).range([40, height - 30]).padding(0);

    svg.attr('width', width).attr('height', height);

    // Eje Y: años
    svg.append('g')
      .attr('transform', 'translate(80,0)')
      .call(d3.axisLeft(y).tickValues(Y_TICKS.filter(t => years.includes(t))))
      .call(g => g.selectAll('.domain').attr('stroke', 'none'))
      .call(g => g.selectAll('.tick line').attr('stroke', 'none'))
      .call(g => g.selectAll('.tick text').attr('fill', '#222').attr('font-size', 13));

    // Eje X: % del total
    if (showXAxis) {
      const axis = svg.append('g')
        .attr('transform', `translate(0,${height - 20})`)
        .call(d3.axisBottom(x).tickValues(width < 400 ? X_TICKS_ANGOSTO : X_TICKS).tickFormat(d => `${Math.round(d * 100)}%`));
      if (showXAxisTicksOnly) {
        axis.call(g => g.selectAll('.domain').remove()).call(g => g.selectAll('.tick line').remove());
      } else {
        axis.call(g => g.selectAll('.domain').attr('stroke', '#333')).call(g => g.selectAll('.tick line').attr('stroke', '#333'));
        svg.append('text')
          .attr('x', width / 2)
          .attr('y', height - 8)
          .attr('text-anchor', 'middle')
          .attr('fill', '#333')
          .attr('font-size', 14)
          .text('% del total');
      }
      axis.selectAll('.tick text').attr('fill', '#222').attr('font-size', 13).attr('font-weight', 'bold');
    }

    const tooltip = d3.select('body').append('div')
      .attr('class', 'd3-tooltip')
      .style('position', 'absolute')
      .style('background', 'rgba(37,35,35,0.75)')
      .style('border', 'none')
      .style('border-radius', '6px')
      .style('padding', '8px 12px')
      .style('font-size', '13px')
      .style('pointer-events', 'none')
      .style('z-index', 1000)
      .style('display', 'none')
      .style('color', '#fff');

    const rects = svg.selectAll('g.layer')
      .data(series)
      .join('g')
      .attr('class', 'layer')
      .attr('fill', d => colorMap[d.key] || '#ccc')
      .selectAll('rect')
      .data(d => d.map(v => ({ ...v, key: d.key })))
      .join('rect')
      .attr('y', d => y(d.data.year))
      .attr('x', d => x(d[0]))
      .attr('width', d => x(d[1]) - x(d[0]))
      .attr('height', y.bandwidth())
      .attr('opacity', 0.8)
      .attr('stroke', '#222')
      .attr('stroke-width', 1);

    rects
      .on('mousemove', (event, d) => {
        const percent = 100 * (d[1] - d[0]);
        const monto = d.data.usd[d.key] / 1e6;
        tooltip
          .style('display', 'block')
          .html(
            `<span style='color:#bf0603;font-size:13px;'>${d.data.year} · ${d.key}</span>` +
            `<span style='color:#fff;font-size:13px;'>: ${percent.toFixed(1)}%` +
            ` (${monto.toLocaleString('es-ES', { maximumFractionDigits: 1 })} M USD)</span>`,
          )
          .style('left', `${event.pageX + 16}px`)
          .style('top', `${event.pageY - 24}px`);
        rects.attr('opacity', r => (r.data.year === d.data.year && r.key === d.key ? 1 : 0.32));
      })
      .on('mouseleave', () => {
        tooltip.style('display', 'none');
        rects.attr('opacity', 0.8);
      });

    // Líneas de referencia en 20/40/60/80%; se prolongan para unir los dos gráficos.
    for (const val of REF_LINES) {
      let y2 = height - 30 + 100;
      if (showXAxisTicksOnly) y2 = height - 32;
      else if (extendRefLinesDown) y2 = height - 30 + GAP_ENTRE_GRAFICOS + 100;
      svg.append('line')
        .attr('x1', x(val))
        .attr('x2', x(val))
        .attr('y1', extendRefLinesDown ? 40 : -100)
        .attr('y2', y2)
        .attr('stroke', '#222')
        .attr('stroke-width', 1)
        .attr('stroke-dasharray', '4,3');
    }

    return () => tooltip.remove();
  }, [data, width, height, colorMap, showXAxis, showXAxisTicksOnly, extendRefLinesDown]);

  return (
    <div ref={containerRef} style={{ flex: '1 1 0', minWidth: 0, maxWidth }}>
      <svg ref={ref} width={width} height={height} style={{ display: 'block' }} />
    </div>
  );
}
