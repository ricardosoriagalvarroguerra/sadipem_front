import { GRILLA, TINTA } from '../../lib/tema';

/** Ejes discretos: sin línea de dominio ni marcas, texto secundario con cifras tabulares. */
export function estilizarEje(g, { fontSize = 12, fontWeight = 400 } = {}) {
  g.select('.domain').remove();
  g.selectAll('.tick line').remove();
  g.selectAll('.tick text')
    .attr('fill', TINTA.secundaria)
    .attr('font-size', fontSize)
    .attr('font-weight', fontWeight)
    .style('font-variant-numeric', 'tabular-nums');
  return g;
}

/** Líneas de grilla horizontales (hairline sólida) para los valores de `ticks`. */
export function grillaHorizontal(capa, y, ticks, x0, x1) {
  capa.selectAll('line.grilla-h')
    .data(ticks)
    .join('line')
    .attr('class', 'grilla-h')
    .attr('x1', x0)
    .attr('x2', x1)
    .attr('y1', d => Math.round(y(d)) + 0.5)
    .attr('y2', d => Math.round(y(d)) + 0.5)
    .attr('stroke', GRILLA)
    .attr('stroke-width', 1);
}

/** Líneas de grilla verticales (hairline sólida). */
export function grillaVertical(capa, x, ticks, y0, y1) {
  capa.selectAll('line.grilla-v')
    .data(ticks)
    .join('line')
    .attr('class', 'grilla-v')
    .attr('x1', d => Math.round(x(d)) + 0.5)
    .attr('x2', d => Math.round(x(d)) + 0.5)
    .attr('y1', y0)
    .attr('y2', y1)
    .attr('stroke', GRILLA)
    .attr('stroke-width', 1);
}

/** Título de eje en texto secundario. */
export function tituloEje(svg, texto, { x, y, anchor = 'middle', rotar = false }) {
  const t = svg.append('text')
    .attr('x', x)
    .attr('y', y)
    .attr('text-anchor', anchor)
    .attr('fill', TINTA.secundaria)
    .attr('font-size', 12)
    .text(texto);
  if (rotar) t.attr('transform', `rotate(-90,${x},${y})`);
  return t;
}
