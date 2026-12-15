import * as d3 from 'd3';
import { useEffect, useRef } from 'react';
import { CLUSTER_COLORS } from '../../data/clusters';
import { escapeHtml } from '../../lib/format';

const MARGIN = { top: 30, right: 30, bottom: 50, left: 50 };
const colorCluster = c => CLUSTER_COLORS[c % CLUSTER_COLORS.length];

/**
 * Dispersión PCA1 vs PCA2 coloreada por cluster. Usa el D3 del bundle: antes
 * se descargaba otra copia de D3 desde un CDN y, si fallaba, el gráfico no aparecía.
 */
export default function ClusterScatter({ data, width = 650, height = 600 }) {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();
    if (!data || data.length === 0) return undefined;

    const w = width - MARGIN.left - MARGIN.right;
    const h = height - MARGIN.top - MARGIN.bottom;
    const x = d3.scaleLinear().domain(d3.extent(data, d => d.PCA1)).range([0, w]).nice();
    const y = d3.scaleLinear().domain(d3.extent(data, d => d.PCA2)).range([h, 0]).nice();

    svg.append('g')
      .attr('transform', `translate(${MARGIN.left},${MARGIN.top + h})`)
      .call(d3.axisBottom(x).ticks(8))
      .call(g => g.selectAll('text').attr('font-size', 13));
    svg.append('g')
      .attr('transform', `translate(${MARGIN.left},${MARGIN.top})`)
      .call(d3.axisLeft(y).ticks(8))
      .call(g => g.selectAll('text').attr('font-size', 13));
    svg.append('text')
      .attr('x', MARGIN.left + w / 2)
      .attr('y', MARGIN.top + h + 38)
      .attr('text-anchor', 'middle')
      .attr('fill', '#333')
      .attr('font-size', 15)
      .text('PCA 1');
    svg.append('text')
      .attr('x', MARGIN.left - 36)
      .attr('y', MARGIN.top + h / 2)
      .attr('text-anchor', 'middle')
      .attr('fill', '#333')
      .attr('font-size', 15)
      .attr('transform', `rotate(-90,${MARGIN.left - 36},${MARGIN.top + h / 2})`)
      .text('PCA 2');

    const tooltip = d3.select('body').append('div')
      .attr('class', 'd3-tooltip-cluster')
      .style('position', 'absolute')
      .style('background', 'rgba(255,255,255,0.97)')
      .style('border', '1.5px solid #c1121f')
      .style('border-radius', '7px')
      .style('padding', '10px 16px')
      .style('font-size', '13px')
      .style('pointer-events', 'none')
      .style('z-index', 2000)
      .style('color', '#222')
      .style('display', 'none');

    // Al pasar el mouse se atenúan los otros clusters sin redibujar el SVG.
    const puntos = svg.append('g')
      .attr('transform', `translate(${MARGIN.left},${MARGIN.top})`)
      .selectAll('circle')
      .data(data)
      .join('circle')
      .attr('cx', d => x(d.PCA1))
      .attr('cy', d => y(d.PCA2))
      .attr('r', 8)
      .attr('fill', d => colorCluster(d.cluster))
      .attr('stroke', '#222')
      .attr('stroke-width', 1.2)
      .attr('opacity', 0.85);

    puntos
      .on('mousemove', function onMove(event, d) {
        puntos.attr('opacity', p => (p.cluster === d.cluster ? 1 : 0.2));
        d3.select(this).attr('stroke-width', 3);
        tooltip
          .style('display', 'block')
          .html(
            `<b>${escapeHtml(d.nombre_acreedor)}</b><br/>` +
            `<span style='color:#888'>Sector:</span> ${escapeHtml(d.sector)}<br/>` +
            `<span style='color:#888'>Tipo ente:</span> ${escapeHtml(d.tipo_ente)}<br/>` +
            `<span style='color:#888'>Tiempo préstamo:</span> ${d.tiempo_prestamo.toFixed(2)}<br/>` +
            `<span style='color:#888'>USD:</span> $${d.valor_usd.toLocaleString('es-ES', { maximumFractionDigits: 0 })}`,
          )
          .style('left', `${event.pageX + 18}px`)
          .style('top', `${event.pageY - 24}px`);
      })
      .on('mouseleave', function onLeave() {
        puntos.attr('opacity', 0.85);
        d3.select(this).attr('stroke-width', 1.2);
        tooltip.style('display', 'none');
      });

    const clusters = [...new Set(data.map(d => d.cluster))].sort(d3.ascending);
    svg.append('g')
      .attr('transform', `translate(${MARGIN.left + 10},${MARGIN.top + 10})`)
      .selectAll('g')
      .data(clusters)
      .join('g')
      .attr('transform', (d, i) => `translate(0,${i * 26})`)
      .each(function addItem(d) {
        const item = d3.select(this);
        item.append('rect').attr('width', 18).attr('height', 18).attr('fill', colorCluster(d)).attr('stroke', '#222');
        item.append('text').attr('x', 26).attr('y', 13).attr('font-size', 14).attr('fill', '#222').text(`Cluster ${d}`);
      });

    return () => tooltip.remove();
  }, [data, width, height]);

  return <svg ref={ref} width={width} height={height} style={{ display: 'block' }} />;
}
