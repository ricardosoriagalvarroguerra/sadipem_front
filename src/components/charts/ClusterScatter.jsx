import * as d3 from 'd3';
import { useEffect, useRef } from 'react';
import { CLUSTER_COLORS, CLUSTER_INSIGHTS } from '../../data/clusters';
import { duracion, TINTA } from '../../lib/tema';
import { estilizarEje, grillaHorizontal, grillaVertical, tituloEje } from './ejes';
import { crearTooltip } from './tooltip';

const MARGIN = { top: 16, right: 18, bottom: 44, left: 52 };
const RADIO_HOVER = 24;
const colorCluster = c => CLUSTER_COLORS[c % CLUSTER_COLORS.length];
const nombreCluster = c => CLUSTER_INSIGHTS.find(i => i.cluster === c)?.nombre ?? `Cluster ${c}`;

/**
 * Dispersión PCA1 vs PCA2 coloreada por cluster, con el contorno (envolvente
 * convexa) de cada grupo. `resaltado` (número de cluster) atenúa los demás.
 */
export default function ClusterScatter({ data, width = 650, height = 600, resaltado = null }) {
  const ref = useRef(null);
  const capas = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();
    if (!data || data.length === 0) return undefined;

    const x = d3.scaleLinear().domain(d3.extent(data, d => d.PCA1)).nice().range([MARGIN.left, width - MARGIN.right]);
    const y = d3.scaleLinear().domain(d3.extent(data, d => d.PCA2)).nice().range([height - MARGIN.bottom, MARGIN.top]);

    grillaHorizontal(svg.append('g'), y, y.ticks(6), MARGIN.left, width - MARGIN.right);
    grillaVertical(svg.append('g'), x, x.ticks(6), MARGIN.top, height - MARGIN.bottom);
    estilizarEje(svg.append('g').attr('transform', `translate(0,${height - MARGIN.bottom + 8})`).call(d3.axisBottom(x).ticks(6).tickSize(0)));
    estilizarEje(svg.append('g').attr('transform', `translate(${MARGIN.left - 8},0)`).call(d3.axisLeft(y).ticks(6).tickSize(0)));
    tituloEje(svg, 'Componente principal 1', { x: (MARGIN.left + width - MARGIN.right) / 2, y: height - 6 });
    tituloEje(svg, 'Componente principal 2', { x: 14, y: (MARGIN.top + height - MARGIN.bottom) / 2, rotar: true });

    // Envolvente de cada cluster (fondo suave del color del grupo).
    const grupos = d3.groups(data, d => d.cluster).sort((a, b) => a[0] - b[0]);
    const hulls = svg.append('g')
      .selectAll('path')
      .data(grupos.map(([cluster, pts]) => ({ cluster, hull: d3.polygonHull(pts.map(p => [x(p.PCA1), y(p.PCA2)])) })).filter(g => g.hull))
      .join('path')
      .attr('d', g => `M${g.hull.join('L')}Z`)
      .attr('fill', g => colorCluster(g.cluster))
      .attr('fill-opacity', 0.07)
      .attr('stroke', g => colorCluster(g.cluster))
      .attr('stroke-opacity', 0.35)
      .attr('stroke-width', 1)
      .attr('stroke-linejoin', 'round');

    const puntos = svg.append('g')
      .selectAll('circle')
      .data(data)
      .join('circle')
      .attr('cx', d => x(d.PCA1))
      .attr('cy', d => y(d.PCA2))
      .attr('r', 0)
      .attr('fill', d => colorCluster(d.cluster))
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5)
      .attr('opacity', 0.9);
    puntos.transition().duration(duracion(500)).delay((d, i) => duracion(i * 2)).attr('r', 5.5);

    const tooltip = crearTooltip();
    const delaunay = d3.Delaunay.from(data, d => x(d.PCA1), d => y(d.PCA2));
    let activo = null;
    capas.current = { puntos, hulls };

    const hit = svg.append('rect')
      .attr('x', MARGIN.left).attr('y', MARGIN.top)
      .attr('width', width - MARGIN.left - MARGIN.right).attr('height', height - MARGIN.top - MARGIN.bottom)
      .attr('fill', 'transparent');
    hit
      .on('pointermove', event => {
        const [mx, my] = d3.pointer(event);
        const d = data[delaunay.find(mx, my)];
        if (!d || Math.hypot(x(d.PCA1) - mx, y(d.PCA2) - my) > RADIO_HOVER) {
          if (activo) d3.select(activo).attr('r', 5.5).attr('stroke', '#fff');
          activo = null;
          capas.current?.aplicar(null);
          tooltip.hide();
          return;
        }
        const nodo = puntos.filter(p => p === d).node();
        if (nodo !== activo) {
          if (activo) d3.select(activo).attr('r', 5.5).attr('stroke', '#fff');
          activo = nodo;
          d3.select(nodo).raise().attr('r', 8).attr('stroke', TINTA.primaria);
          capas.current?.aplicar(d.cluster);
        }
        tooltip.show({
          x: event.clientX,
          y: event.clientY,
          titulo: d.nombre_acreedor,
          subtitulo: `Cluster ${d.cluster} · ${nombreCluster(d.cluster)}`,
          filas: [
            { color: colorCluster(d.cluster), forma: 'circle', valor: `${(d.valor_usd / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} M USD`, etiqueta: 'Monto' },
            { valor: `${d.tiempo_prestamo.toLocaleString('es-ES', { maximumFractionDigits: 1 })} años`, etiqueta: 'Plazo' },
            { valor: d.tipo_ente === 'Estado' ? 'Estado' : 'Municipio', etiqueta: 'Deudor' },
            { valor: d.sector, etiqueta: 'Sector' },
          ],
        });
      })
      .on('pointerleave', () => {
        if (activo) d3.select(activo).attr('r', 5.5).attr('stroke', '#fff');
        activo = null;
        capas.current?.aplicar(null);
        tooltip.hide();
      });

    return () => {
      tooltip.destroy();
      capas.current = null;
    };
  }, [data, width, height]);

  // Resaltado de un cluster (desde la leyenda o el hover) sin redibujar.
  useEffect(() => {
    if (!capas.current) return;
    const aplicar = c => {
      const foco = c ?? resaltado;
      capas.current.puntos.attr('opacity', d => (foco == null || d.cluster === foco ? 0.9 : 0.12));
      capas.current.hulls.attr('fill-opacity', g => (foco == null ? 0.07 : g.cluster === foco ? 0.14 : 0.02));
    };
    capas.current.aplicar = aplicar;
    aplicar(null);
  }, [resaltado, data, width, height]);

  return (
    <svg
      ref={ref}
      width={width}
      height={height}
      role="img"
      aria-label={`${data.length} operaciones agrupadas en ${new Set(data.map(d => d.cluster)).size} clusters según sus dos componentes principales. La pestaña Insights resume cada grupo.`}
      style={{ display: 'block' }}
    />
  );
}
