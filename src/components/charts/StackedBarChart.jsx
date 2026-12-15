import * as d3 from 'd3';
import { useEffect, useId, useRef } from 'react';
import { apilarPorAnio } from '../../lib/agregados';
import { COLOR_CLASIFICACION, duracion, fmtPct, fmtUsdM, SUPERFICIE, TINTA } from '../../lib/tema';
import { estilizarEje, grillaVertical } from './ejes';
import { centroDe, crearTooltip } from './tooltip';

const X_TICKS = [0, 0.2, 0.4, 0.6, 0.8, 1];
const X_TICKS_ANGOSTO = [0, 0.5, 1];
const GAP = 2; // separación (color de fondo) entre segmentos
const RADIO = 4; // extremo redondeado de la barra
const BARRA_MAX = 26;

/** Rectángulo con las esquinas derechas redondeadas (extremo de la barra). */
function barraRedondeada(x, y, w, h, r) {
  if (w <= 0) return '';
  const rr = Math.min(r, w, h / 2);
  return `M${x},${y}h${w - rr}a${rr},${rr} 0 0 1 ${rr},${rr}v${h - 2 * rr}a${rr},${rr} 0 0 1 ${-rr},${rr}h${-(w - rr)}z`;
}

function barraRecta(x, y, w, h) {
  return w > 0 ? `M${x},${y}h${w}v${h}h${-w}z` : '';
}

/**
 * Barras horizontales apiladas al 100% (Externo vs Interno) por año.
 * - Cada fila es un objetivo de hover y de foco (Tab) con su tooltip.
 * - `highlightYear`/`onHoverYear` sincronizan el resaltado entre gráficos.
 */
export default function StackedBarChart({
  data,
  width,
  height,
  titulo,
  showXAxis = true,
  referencia = 0.5,
  highlightYear = null,
  onHoverYear,
}) {
  const ref = useRef(null);
  const clipId = `clip-${useId().replace(/[^a-zA-Z0-9-]/g, '')}`;
  const hoverRef = useRef(onHoverYear);

  useEffect(() => {
    hoverRef.current = onHoverYear;
  }, [onHoverYear]);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();
    if (!data || data.length === 0 || width === 0) return undefined;

    const filas = apilarPorAnio(data);
    const years = filas.map(f => f.year);
    const margin = { top: 6, right: 22, bottom: showXAxis ? 26 : 6, left: 46 };
    const x = d3.scaleLinear().domain([0, 1]).range([margin.left, width - margin.right]);
    const y = d3.scaleBand().domain(years).range([margin.top, height - margin.bottom]).paddingInner(0.22).paddingOuter(0.08);
    const alto = Math.min(y.bandwidth(), BARRA_MAX);
    const desfase = (y.bandwidth() - alto) / 2;

    svg.attr('width', width).attr('height', height);

    // Grilla vertical (hairline) y eje de años.
    grillaVertical(svg.append('g'), x, X_TICKS, margin.top, height - margin.bottom);
    estilizarEje(svg.append('g').attr('transform', `translate(${margin.left - 6},0)`).call(d3.axisLeft(y).tickSize(0)));
    if (showXAxis) {
      estilizarEje(svg.append('g')
        .attr('transform', `translate(0,${height - margin.bottom + 6})`)
        .call(d3.axisBottom(x).tickValues(width < 400 ? X_TICKS_ANGOSTO : X_TICKS).tickFormat(d => `${Math.round(d * 100)}%`).tickSize(0)));
    }

    // Las barras se revelan de izquierda a derecha con un clip animado.
    const clip = svg.append('clipPath').attr('id', clipId).append('rect')
      .attr('x', 0).attr('y', 0).attr('height', height).attr('width', margin.left);
    clip.transition().duration(duracion(700)).ease(d3.easeCubicOut).attr('width', width);

    const tooltip = crearTooltip();
    const capa = svg.append('g').attr('clip-path', `url(#${clipId})`);

    const grupos = capa.selectAll('g.fila')
      .data(filas)
      .join('g')
      .attr('class', 'fila foco-grafico')
      .attr('tabindex', 0)
      .attr('role', 'img')
      .attr('aria-label', f => `${titulo ? `${titulo}, ` : ''}${f.year}: externo ${fmtPct(100 * f.Externo)} (${fmtUsdM(f.usd.Externo)}), interno ${fmtPct(100 * f.Interno)} (${fmtUsdM(f.usd.Interno)})`);

    // Zona de hover: toda la fila, más grande que la barra.
    grupos.append('rect')
      .attr('x', 0)
      .attr('y', f => y(f.year) - (y.step() - y.bandwidth()) / 2)
      .attr('width', width)
      .attr('height', y.step())
      .attr('fill', 'transparent');

    grupos.each(function dibujar(f) {
      const g = d3.select(this);
      const y0 = y(f.year) + desfase;
      const xE = x(f.Externo);
      const hayInterno = f.Interno > 0;
      const finExterno = hayInterno ? xE - GAP / 2 : x(1);
      const anchoExterno = finExterno - x(0);
      g.append('path')
        .attr('class', 'contorno-foco')
        .attr('d', hayInterno ? barraRecta(x(0), y0, anchoExterno, alto) : barraRedondeada(x(0), y0, anchoExterno, alto, RADIO))
        .attr('fill', COLOR_CLASIFICACION.Externo);
      if (hayInterno) {
        const inicio = f.Externo > 0 ? xE + GAP / 2 : x(0);
        g.append('path')
          .attr('class', 'contorno-foco')
          .attr('d', barraRedondeada(inicio, y0, x(1) - inicio, alto, RADIO))
          .attr('fill', COLOR_CLASIFICACION.Interno);
      }
      // % externo dentro del segmento rojo, solo si entra con margen.
      const etiqueta = fmtPct(100 * f.Externo, 0);
      if (anchoExterno >= etiqueta.length * 7 + 16 && alto >= 14) {
        g.append('text')
          .attr('x', x(0) + 8)
          .attr('y', y0 + alto / 2)
          .attr('dy', '0.35em')
          .attr('fill', SUPERFICIE)
          .attr('font-size', 12)
          .attr('font-weight', 600)
          .style('font-variant-numeric', 'tabular-nums')
          .style('pointer-events', 'none')
          .text(etiqueta);
      }
    });

    // Línea de referencia (50%) sobre las barras.
    if (referencia != null) {
      svg.append('line')
        .attr('x1', x(referencia)).attr('x2', x(referencia))
        .attr('y1', margin.top - 2).attr('y2', height - margin.bottom + 2)
        .attr('stroke', TINTA.secundaria)
        .attr('stroke-width', 1.5)
        .attr('stroke-dasharray', '6 4')
        .style('pointer-events', 'none');
    }

    function mostrar(event, f) {
      const punto = event?.clientX != null ? { x: event.clientX, y: event.clientY } : centroDe(this);
      tooltip.show({
        ...punto,
        titulo: String(f.year),
        subtitulo: `${titulo ? `${titulo} · ` : ''}${f.n} operaciones`,
        filas: [
          { color: COLOR_CLASIFICACION.Externo, forma: 'rect', valor: fmtPct(100 * f.Externo), etiqueta: `Externo · ${fmtUsdM(f.usd.Externo)}` },
          { color: COLOR_CLASIFICACION.Interno, forma: 'rect', valor: fmtPct(100 * f.Interno), etiqueta: `Interno · ${fmtUsdM(f.usd.Interno)}` },
        ],
        nota: `Total: ${fmtUsdM(f.total)}`,
      });
      hoverRef.current?.(f.year);
    }
    function ocultar() {
      tooltip.hide();
      hoverRef.current?.(null);
    }
    grupos
      .on('pointermove', mostrar)
      .on('focus', mostrar)
      .on('pointerleave', ocultar)
      .on('blur', ocultar);

    return () => tooltip.destroy();
  }, [data, width, height, titulo, showXAxis, referencia, clipId]);

  // Resaltado del año (propio o del otro gráfico) sin redibujar.
  useEffect(() => {
    d3.select(ref.current).selectAll('g.fila')
      .transition('resaltado').duration(duracion(150))
      .attr('opacity', f => (highlightYear == null || f.year === highlightYear ? 1 : 0.35));
  }, [highlightYear, data, width, height]);

  return <svg ref={ref} width={width} height={height} style={{ display: 'block', flex: 'none' }} />;
}
