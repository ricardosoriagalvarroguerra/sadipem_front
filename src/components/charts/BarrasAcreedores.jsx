import * as d3 from 'd3';
import { useEffect, useRef } from 'react';
import { duracion, fmtM, fmtPct, fmtUsdM, ROJO, TINTA } from '../../lib/tema';
import { centroDe, crearTooltip } from './tooltip';

const ALTO_FILA = 28;
const BARRA = 16;
const RADIO = 4;
const GRIS = '#9a9a9a';

function barraRedondeada(x, y, w, h, r) {
  if (w <= 0) return '';
  const rr = Math.min(r, w, h / 2);
  return `M${x},${y}h${w - rr}a${rr},${rr} 0 0 1 ${rr},${rr}v${h - 2 * rr}a${rr},${rr} 0 0 1 ${-rr},${rr}h${-(w - rr)}z`;
}

const recortar = (texto, max) => (texto.length > max ? `${texto.slice(0, max - 1)}…` : texto);

/**
 * Principales acreedores por monto: barras horizontales con el monto en la
 * punta. FONPLATA en rojo, el resto en gris. Clic o Enter filtra por acreedor.
 */
export default function BarrasAcreedores({ data, width, seleccionado, onSelect }) {
  const ref = useRef(null);
  const onSelectRef = useRef(onSelect);
  useEffect(() => { onSelectRef.current = onSelect; }, [onSelect]);
  const height = data.length * ALTO_FILA + 8;

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();
    if (!data.length || width === 0) return undefined;
    svg.attr('width', width).attr('height', height);

    const anchoEtiqueta = Math.min(200, Math.round(width * 0.34));
    const anchoValor = 72;
    const x = d3.scaleLinear().domain([0, d3.max(data, d => d.usd) || 1]).range([0, Math.max(10, width - anchoEtiqueta - anchoValor)]);
    const maxChars = Math.floor(anchoEtiqueta / 7);
    const tooltip = crearTooltip();
    const t = d3.transition().duration(duracion(500)).ease(d3.easeCubicOut);

    const filas = svg.selectAll('g')
      .data(data)
      .join('g')
      .attr('class', 'fila-acreedor foco-grafico')
      .attr('transform', (d, i) => `translate(0,${4 + i * ALTO_FILA})`)
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr('aria-label', d => `${d.acreedor}: ${fmtUsdM(d.usd)}, ${d.n} operaciones. Enter para filtrar por este acreedor`)
      .style('cursor', 'pointer');

    filas.append('rect').attr('width', width).attr('height', ALTO_FILA).attr('fill', 'transparent');
    filas.append('text')
      .attr('x', anchoEtiqueta - 10).attr('y', ALTO_FILA / 2).attr('dy', '0.35em')
      .attr('text-anchor', 'end').attr('font-size', 12).attr('fill', TINTA.primaria)
      .text(d => recortar(d.corto, maxChars));
    filas.append('path')
      .attr('class', 'contorno-foco')
      .attr('fill', d => (d.corto === 'FONPLATA' ? ROJO : GRIS))
      .attr('d', barraRedondeada(anchoEtiqueta, (ALTO_FILA - BARRA) / 2, 0, BARRA, RADIO))
      .transition(t)
      .attrTween('d', d => k => barraRedondeada(anchoEtiqueta, (ALTO_FILA - BARRA) / 2, Math.max(1, x(d.usd) * k), BARRA, RADIO));
    filas.append('text')
      .attr('x', d => anchoEtiqueta + Math.max(1, x(d.usd)) + 6).attr('y', ALTO_FILA / 2).attr('dy', '0.35em')
      .attr('font-size', 12).attr('fill', TINTA.secundaria)
      .style('font-variant-numeric', 'tabular-nums')
      .text(d => fmtM(d.usd / 1e6, 0));

    function mostrar(event, d) {
      const punto = event?.clientX != null ? { x: event.clientX, y: event.clientY } : centroDe(this);
      tooltip.show({
        ...punto,
        titulo: d.acreedor,
        subtitulo: 'Clic para filtrar',
        filas: [
          { color: d.corto === 'FONPLATA' ? ROJO : GRIS, forma: 'rect', valor: fmtUsdM(d.usd), etiqueta: 'Monto aprobado' },
          { valor: fmtPct(d.pct), etiqueta: 'del total filtrado' },
          { valor: String(d.n), etiqueta: 'operaciones' },
        ],
      });
    }
    filas
      .on('pointermove', mostrar)
      .on('focus', mostrar)
      .on('pointerleave', () => tooltip.hide())
      .on('blur', () => tooltip.hide())
      .on('click', (event, d) => onSelectRef.current?.(d.acreedor))
      .on('keydown', (event, d) => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelectRef.current?.(d.acreedor); }
      });

    return () => tooltip.destroy();
  }, [data, width, height]);

  useEffect(() => {
    d3.select(ref.current).selectAll('g.fila-acreedor')
      .attr('opacity', d => (!seleccionado || d.acreedor === seleccionado ? 1 : 0.35))
      .attr('aria-pressed', d => String(d.acreedor === seleccionado));
  }, [seleccionado, data, width]);

  return <svg ref={ref} width={width} height={height} style={{ display: 'block' }} role="group" aria-label="Principales acreedores por monto" />;
}
