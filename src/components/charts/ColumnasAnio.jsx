import * as d3 from 'd3';
import { useEffect, useRef } from 'react';
import { COLOR_CLASIFICACION, duracion, fmtM, fmtUsdM } from '../../lib/tema';
import { estilizarEje, grillaHorizontal } from './ejes';
import { centroDe, crearTooltip } from './tooltip';

const MARGIN = { top: 12, right: 8, bottom: 28, left: 56 };
const GAP = 2;
const RADIO = 4;

/** Columna con esquinas superiores redondeadas. */
function columnaRedondeada(x, y, w, h, r) {
  if (h <= 0) return '';
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}v${-(h - rr)}a${rr},${rr} 0 0 1 ${rr},${-rr}h${w - 2 * rr}a${rr},${rr} 0 0 1 ${rr},${rr}v${h - rr}z`;
}

function columnaRecta(x, y, w, h) {
  return h > 0 ? `M${x},${y}h${w}v${h}h${-w}z` : '';
}

/**
 * Monto aprobado por año, apilado en Externo (abajo) e Interno. Cada año es
 * un objetivo de hover y de foco; clic o Enter lo eligen como filtro.
 */
export default function ColumnasAnio({ data, width, height, seleccionado, onSelect }) {
  const ref = useRef(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();
    if (!data.length || width === 0) return undefined;
    svg.attr('width', width).attr('height', height);

    const y = d3.scaleLinear().domain([0, d3.max(data, d => d.total) || 1]).nice().range([height - MARGIN.bottom, MARGIN.top]);
    // El margen izquierdo se ajusta a la etiqueta más ancha del eje (con todo
    // el período, "25.000 M" no entra en un margen fijo).
    const grilla = svg.append('g');
    const ejeY = estilizarEje(svg.append('g')
      .call(d3.axisLeft(y).ticks(4).tickSize(0).tickFormat(d => fmtM(d / 1e6, 0))));
    const anchoEtiquetas = d3.max(ejeY.selectAll('.tick text').nodes(), n => n.getBBox().width) || 0;
    const izquierda = Math.max(MARGIN.left, Math.ceil(anchoEtiquetas) + 14);
    ejeY.attr('transform', `translate(${izquierda - 8},0)`);

    const x = d3.scaleBand().domain(data.map(d => d.year)).range([izquierda, width - MARGIN.right]).paddingInner(0.3).paddingOuter(0.1);
    const ancho = Math.min(x.bandwidth(), 28);
    const desfase = (x.bandwidth() - ancho) / 2;
    const cadaCuanto = Math.ceil(data.length / Math.max(1, Math.floor((width - izquierda) / 44)));

    grillaHorizontal(grilla, y, y.ticks(4), izquierda, width - MARGIN.right);
    estilizarEje(svg.append('g').attr('transform', `translate(0,${height - MARGIN.bottom + 8})`)
      .call(d3.axisBottom(x).tickSize(0).tickValues(data.map(d => d.year).filter((yr, i) => i % cadaCuanto === 0))));

    const tooltip = crearTooltip();
    const grupos = svg.append('g')
      .selectAll('g')
      .data(data)
      .join('g')
      .attr('class', 'columna foco-grafico')
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr('aria-label', d => `${d.year}: ${fmtUsdM(d.total)}, ${d.n} operaciones. Enter para filtrar por este año`)
      .style('cursor', 'pointer');

    grupos.append('rect')
      .attr('x', d => x(d.year) - (x.step() - x.bandwidth()) / 2)
      .attr('y', MARGIN.top)
      .attr('width', x.step())
      .attr('height', height - MARGIN.top - MARGIN.bottom)
      .attr('fill', 'transparent');

    const t = d3.transition().duration(duracion(500)).ease(d3.easeCubicOut);
    grupos.each(function dibujar(d) {
      const g = d3.select(this);
      const x0 = x(d.year) + desfase;
      const yE = y(d.Externo);
      const altoE = y(0) - yE;
      const hayInterno = d.Interno > 0;
      const altoI = hayInterno ? yE - y(d.total) - (d.Externo > 0 ? GAP : 0) : 0;
      const externo = g.append('path').attr('class', 'contorno-foco').attr('fill', COLOR_CLASIFICACION.Externo);
      const interno = g.append('path').attr('class', 'contorno-foco').attr('fill', COLOR_CLASIFICACION.Interno);
      externo.attr('d', columnaRecta(x0, y(0), ancho, 0));
      interno.attr('d', columnaRecta(x0, y(0), ancho, 0));
      externo.transition(t).attrTween('d', () => k => (hayInterno
        ? columnaRecta(x0, y(0) - altoE * k, ancho, altoE * k)
        : columnaRedondeada(x0, y(0) - altoE * k, ancho, altoE * k, RADIO)));
      interno.transition(t).attrTween('d', () => k => columnaRedondeada(x0, y(0) - (altoE + (d.Externo > 0 ? GAP : 0) + altoI) * k, ancho, altoI * k, RADIO));
    });

    function mostrar(event, d) {
      const punto = event?.clientX != null ? { x: event.clientX, y: event.clientY } : centroDe(this);
      tooltip.show({
        ...punto,
        titulo: String(d.year),
        subtitulo: `${d.n} operaciones · clic para filtrar`,
        filas: [
          { color: COLOR_CLASIFICACION.Externo, forma: 'rect', valor: fmtUsdM(d.Externo), etiqueta: 'Externo' },
          { color: COLOR_CLASIFICACION.Interno, forma: 'rect', valor: fmtUsdM(d.Interno), etiqueta: 'Interno' },
        ],
        nota: `Total: ${fmtUsdM(d.total)}`,
      });
    }
    grupos
      .on('pointermove', mostrar)
      .on('focus', mostrar)
      .on('pointerleave', () => tooltip.hide())
      .on('blur', () => tooltip.hide())
      .on('click', (event, d) => onSelectRef.current?.(d.year))
      .on('keydown', (event, d) => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelectRef.current?.(d.year); }
      });

    return () => tooltip.destroy();
  }, [data, width, height]);

  useEffect(() => {
    d3.select(ref.current).selectAll('g.columna')
      .attr('opacity', d => (seleccionado == null || d.year === seleccionado ? 1 : 0.35))
      .attr('aria-pressed', d => String(d.year === seleccionado));
  }, [seleccionado, data, width, height]);

  return <svg ref={ref} width={width} height={height} style={{ display: 'block' }} />;
}
