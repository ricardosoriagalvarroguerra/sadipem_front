import * as d3 from 'd3';
import { useEffect, useMemo, useRef } from 'react';
import { estadisticasBoxplot, operacionesPorAcreedor } from '../../lib/boxplot';
import { duracion, fmtAnios, fmtM, ROJO, SUPERFICIE, TINTA } from '../../lib/tema';
import { estilizarEje, grillaHorizontal, tituloEje } from './ejes';
import { centroDe, crearTooltip } from './tooltip';

const MARGIN = { top: 30, right: 16, bottom: 34, left: 56 };
const GRIS_CAJA = '#8f8f8f';
const colorDe = acreedor => (acreedor === 'FONPLATA' ? ROJO : GRIS_CAJA);

// Desplazamiento horizontal fijo por operación (pseudoaleatorio pero estable).
function jitter(i) {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  return s - Math.floor(s) - 0.5;
}

/**
 * Box plot de montos por acreedor (millones USD) con las operaciones
 * individuales detrás de cada caja. FONPLATA en rojo y el resto en gris.
 */
export default function BoxPlot({ datos, width = 600, height = 380, acreedoresMostrar }) {
  const ref = useRef(null);
  const cajas = useMemo(
    () => estadisticasBoxplot(operacionesPorAcreedor(datos, acreedoresMostrar), acreedoresMostrar),
    [datos, acreedoresMostrar],
  );

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();
    if (!cajas.some(c => c.stats)) return undefined;

    svg.attr('width', width).attr('height', height);
    const x = d3.scaleBand().domain(acreedoresMostrar).range([MARGIN.left, width - MARGIN.right]).padding(0.3);
    const maxInlier = d3.max(cajas, c => c.stats?.max) || 1;
    const y = d3.scaleLinear().domain([0, maxInlier]).nice().range([height - MARGIN.bottom, MARGIN.top]);
    const tope = y.domain()[1];
    const anchoCaja = Math.min(x.bandwidth(), 72);
    const centro = a => x(a) + x.bandwidth() / 2;

    grillaHorizontal(svg.append('g'), y, y.ticks(5), MARGIN.left, width - MARGIN.right);
    estilizarEje(svg.append('g').attr('transform', `translate(${MARGIN.left - 8},0)`)
      .call(d3.axisLeft(y).ticks(5).tickSize(0).tickFormat(d => fmtM(d, 0))));
    estilizarEje(svg.append('g').attr('transform', `translate(0,${height - MARGIN.bottom + 8})`)
      .call(d3.axisBottom(x).tickSize(0)), { fontSize: 13, fontWeight: 600 })
      .selectAll('.tick text').attr('fill', TINTA.primaria);
    tituloEje(svg, 'Monto por operación (millones USD)', { x: MARGIN.left - 50, y: 14, anchor: 'start' });

    // Operaciones individuales (las que caben en la escala).
    const puntos = cajas.flatMap(c => c.ops
      .filter(o => o.millones <= tope)
      .map((o, i) => ({ ...o, px: centro(c.acreedor) + jitter(i + 1) * anchoCaja * 0.7, py: y(o.millones) })));
    svg.append('g')
      .selectAll('circle')
      .data(puntos)
      .join('circle')
      .attr('cx', d => d.px)
      .attr('cy', d => d.py)
      .attr('r', 2.6)
      .attr('fill', d => colorDe(d.acreedor))
      .attr('opacity', 0)
      .transition().duration(duracion(500)).delay(duracion(250))
      .attr('opacity', d => (d.acreedor === 'FONPLATA' ? 0.45 : 0.3));

    const tooltip = crearTooltip();
    const grupos = svg.append('g')
      .selectAll('g.caja')
      .data(cajas.filter(c => c.stats))
      .join('g')
      .attr('class', 'caja foco-grafico')
      .attr('tabindex', 0)
      .attr('role', 'img')
      .attr('aria-label', c => `${c.acreedor}: ${c.stats.n} operaciones, mediana ${fmtM(c.stats.median)} USD, rango intercuartil ${fmtM(c.stats.q1)} a ${fmtM(c.stats.q3)} USD`);

    grupos.each(function dibujar(c) {
      const g = d3.select(this);
      const color = colorDe(c.acreedor);
      const cx = centro(c.acreedor);
      const x0 = cx - anchoCaja / 2;
      const { min, q1, median, q3, max } = c.stats;
      const t = () => d3.transition().duration(duracion(600)).ease(d3.easeCubicOut);
      // Bigotes
      for (const [a, b] of [[min, q1], [q3, max]]) {
        g.append('line').attr('x1', cx).attr('x2', cx).attr('y1', y(median)).attr('y2', y(median))
          .attr('stroke', color).attr('stroke-width', 1.5)
          .transition(t()).attr('y1', y(a)).attr('y2', y(b));
      }
      for (const v of [min, max]) {
        g.append('line').attr('x1', cx - anchoCaja / 4).attr('x2', cx + anchoCaja / 4).attr('y1', y(median)).attr('y2', y(median))
          .attr('stroke', color).attr('stroke-width', 1.5)
          .transition(t()).attr('y1', y(v)).attr('y2', y(v));
      }
      // Caja (crece desde la mediana)
      g.append('rect')
        .attr('class', 'contorno-foco')
        .attr('x', x0).attr('width', anchoCaja).attr('rx', 4)
        .attr('y', y(median)).attr('height', 0)
        .attr('fill', color).attr('fill-opacity', 0.14)
        .attr('stroke', color).attr('stroke-width', 2)
        .transition(t()).attr('y', y(q3)).attr('height', Math.max(1, y(q1) - y(q3)));
      g.append('line')
        .attr('x1', x0).attr('x2', x0 + anchoCaja).attr('y1', y(median)).attr('y2', y(median))
        .attr('stroke', color).attr('stroke-width', 3).attr('stroke-linecap', 'round');
      // Atípicos fuera de escala: se indican arriba con su cantidad.
      const fuera = c.outliers.filter(o => o.millones > tope).length;
      if (fuera > 0) {
        g.append('text')
          .attr('x', cx).attr('y', MARGIN.top - 8)
          .attr('text-anchor', 'middle')
          .attr('fill', TINTA.secundaria).attr('font-size', 11)
          .text(`▲ ${fuera} más`);
      }
      // Rótulo directo solo para FONPLATA (es la historia de la diapositiva).
      if (c.acreedor === 'FONPLATA') {
        const lx = x0 + anchoCaja + 8;
        g.append('text')
          .attr('x', lx).attr('y', y(median)).attr('dy', '0.35em')
          .attr('fill', TINTA.primaria).attr('font-size', 12).attr('font-weight', 600)
          .attr('paint-order', 'stroke').attr('stroke', SUPERFICIE).attr('stroke-width', 3)
          .text(`Mediana ${fmtM(median)}`);
      }
    });

    function tooltipCaja(c, punto) {
      const { n, min, q1, median, q3, max } = c.stats;
      tooltip.show({
        ...punto,
        titulo: c.acreedor,
        subtitulo: `${n} operaciones`,
        filas: [
          { valor: fmtM(median), etiqueta: 'Mediana' },
          { valor: `${fmtM(q1)} – ${fmtM(q3)}`, etiqueta: 'Rango intercuartil' },
          { valor: `${fmtM(min)} – ${fmtM(max)}`, etiqueta: 'Mín. – máx. (sin atípicos)' },
        ],
        nota: c.outliers.length ? `${c.outliers.length} operaciones atípicas fuera de los bigotes` : undefined,
      });
    }

    // Hover: el punto más cercano (si está a menos de 10 px) o la caja de esa columna.
    const delaunay = d3.Delaunay.from(puntos, d => d.px, d => d.py);
    svg.append('rect')
      .attr('x', MARGIN.left).attr('y', MARGIN.top - 20)
      .attr('width', width - MARGIN.left - MARGIN.right).attr('height', height - MARGIN.top - MARGIN.bottom + 20)
      .attr('fill', 'transparent')
      .on('pointermove', event => {
        const [mx, my] = d3.pointer(event);
        const i = puntos.length ? delaunay.find(mx, my) : -1;
        const p = puntos[i];
        if (p && Math.hypot(p.px - mx, p.py - my) < 10) {
          tooltip.show({
            x: event.clientX,
            y: event.clientY,
            titulo: p.ente || 'Operación',
            subtitulo: p.acreedor,
            filas: [
              { color: colorDe(p.acreedor), forma: 'circle', valor: `${fmtM(p.millones)} USD`, etiqueta: 'Monto' },
              { valor: fmtAnios(Math.round(p.plazo)), etiqueta: 'Plazo' },
              ...(p.year ? [{ valor: String(p.year), etiqueta: 'Año' }] : []),
            ],
          });
          return;
        }
        const col = cajas.find(c => c.stats && Math.abs(centro(c.acreedor) - mx) <= x.step() / 2);
        if (col) tooltipCaja(col, { x: event.clientX, y: event.clientY });
        else tooltip.hide();
      })
      .on('pointerleave', () => tooltip.hide());

    grupos
      .on('focus', function onFocus(event, c) { tooltipCaja(c, centroDe(this)); })
      .on('blur', () => tooltip.hide());

    return () => tooltip.destroy();
  }, [cajas, width, height, acreedoresMostrar]);

  return <svg ref={ref} width={width} height={height} style={{ display: 'block' }} />;
}
