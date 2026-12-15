import * as d3 from 'd3';
import { useEffect, useRef } from 'react';
import { COLOR_FINANCIADOR, normalizaAcreedor } from '../../lib/acreedores';
import { escapeHtml } from '../../lib/format';

const acreedoresMostrarDefault = ['BIRF', 'BID', 'CAF', 'FONPLATA', 'Caixa', 'NDB', 'BNDS'];
const MARGIN = { top: 40, right: 30, bottom: 60, left: 70 };

function colorDe(acreedor, colorOverride, fallback = '#888') {
  return colorOverride?.[acreedor] || COLOR_FINANCIADOR[acreedor] || fallback;
}

/**
 * Dispersión monto (millones USD) vs plazo (años) por acreedor, con leyenda
 * clicable a la derecha. `yMax` fija el tope del eje Y; los puntos por encima
 * no se dibujan (antes quedaban encima de la etiqueta del eje).
 */
export default function ScatterPlot({ datos, width = 600, height = 400, acreedoresMostrar, colorOverride, onLegendClick, legendActive, legendOrder, yMax }) {
  const ref = useRef(null);

  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();
    if (!datos.length) return undefined;

    const listaAcreedores = acreedoresMostrar || acreedoresMostrarDefault;
    const destacarFonplata = colorOverride && Object.keys(colorOverride).length > 0;
    const datosFiltrados = datos
      .filter(d => d.garantia_soberana === 'Si')
      .map(d => ({ ...d, acreedor: normalizaAcreedor(d.nombre_acreedor), valor_millones: (d.valor_usd || 0) / 1e6 }))
      .filter(d => listaAcreedores.includes(d.acreedor) && d.valor_millones > 0 && d.tiempo_prestamo != null);

    svg.attr('width', width).attr('height', height);

    const x = d3.scaleLinear()
      .domain(d3.extent(datosFiltrados, d => d.tiempo_prestamo)).nice()
      .range([MARGIN.left, width - MARGIN.right]);
    const y = d3.scaleLinear()
      .domain([0, (typeof yMax === 'number' ? yMax : d3.max(datosFiltrados, d => d.valor_millones)) || 1]).nice()
      .range([height - MARGIN.bottom, MARGIN.top]);

    svg.append('g')
      .attr('transform', `translate(0,${height - MARGIN.bottom})`)
      .call(d3.axisBottom(x).ticks(6))
      .call(g => g.selectAll('.domain').remove())
      .call(g => g.selectAll('.tick line').remove())
      .selectAll('text')
      .attr('font-size', 15)
      .attr('font-weight', 600)
      .attr('fill', '#222');
    svg.append('g')
      .attr('transform', `translate(${MARGIN.left},0)`)
      .call(d3.axisLeft(y).ticks(4).tickFormat(d => `${d.toLocaleString('es-ES', { maximumFractionDigits: 0 })}M`))
      .call(g => g.selectAll('.domain').remove())
      .call(g => g.selectAll('.tick line').remove())
      .selectAll('text')
      .attr('font-size', 13)
      .attr('fill', '#222')
      .attr('font-weight', 700);
    svg.append('text')
      .attr('x', width / 2)
      .attr('y', height - 20)
      .attr('text-anchor', 'middle')
      .attr('font-size', 15)
      .attr('fill', '#222')
      .text('Tiempo del préstamo (años)');
    svg.append('text')
      .attr('x', MARGIN.left - 50)
      .attr('y', MARGIN.top - 18)
      .attr('text-anchor', 'start')
      .attr('font-size', 15)
      .attr('fill', '#222')
      .text('Valor USD (millones)');

    const tooltip = d3.select('body').append('div')
      .attr('class', 'd3-tooltip-scatter')
      .style('position', 'fixed')
      .style('border', '2px solid #c1121f')
      .style('border-radius', '8px')
      .style('padding', '10px 16px')
      .style('font-size', '14px')
      .style('pointer-events', 'none')
      .style('z-index', 10000)
      .style('display', 'none')
      .style('color', '#fff')
      .style('box-shadow', '0 2px 12px rgba(0,0,0,0.10)');

    const opacidadBase = d => (destacarFonplata && d.acreedor !== 'FONPLATA' ? 0.3 : 0.7);
    const yTope = y.domain()[1];

    // Al pasar el mouse solo cambia la opacidad; antes se redibujaba todo el SVG.
    const puntos = svg.append('g')
      .selectAll('circle')
      .data(datosFiltrados.filter(d => d.valor_millones <= yTope))
      .join('circle')
      .attr('cx', d => x(d.tiempo_prestamo))
      .attr('cy', d => y(d.valor_millones))
      .attr('r', 7)
      .attr('fill', d => colorDe(d.acreedor, colorOverride))
      .attr('opacity', opacidadBase)
      .attr('stroke', '#222')
      .attr('stroke-width', 1.2);

    puntos
      .on('mousemove', (event, d) => {
        puntos.attr('opacity', p => (p.acreedor === d.acreedor ? 1 : 0.2));
        tooltip
          .style('display', 'block')
          .style('background', colorDe(d.acreedor, colorOverride, '#fff'))
          .style('border-color', colorDe(d.acreedor, colorOverride, '#c1121f'))
          .style('left', `${event.clientX + 16}px`)
          .style('top', `${event.clientY - 24}px`)
          .html(
            `<div style='font-weight:700;font-size:15px;margin-bottom:2px;'>${escapeHtml(d.acreedor)}</div>` +
            `<div style='font-size:13px;'>` +
            `Valor: <b>${d.valor_millones.toLocaleString('es-ES', { maximumFractionDigits: 2 })}M USD</b><br/>` +
            `Tiempo: <b>${Math.round(d.tiempo_prestamo)} años</b><br/>` +
            `Ente: <b>${escapeHtml(d.ente)}</b>` +
            `</div>`,
          );
      })
      .on('mouseleave', () => {
        puntos.attr('opacity', opacidadBase);
        tooltip.style('display', 'none');
      });

    return () => tooltip.remove();
  }, [datos, width, height, acreedoresMostrar, colorOverride, yMax]);

  const leyenda = (legendOrder || acreedoresMostrar || acreedoresMostrarDefault).map(a => ({
    key: a,
    color: colorDe(a, colorOverride),
    active: legendActive ? legendActive(a) : true,
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', width: width + 60 }}>
      <svg ref={ref} width={width} height={height} style={{ display: 'block' }} />
      <div style={{ minWidth: 80, marginLeft: 12, display: 'flex', flexDirection: 'column', gap: 8, marginTop: 40 }}>
        {leyenda.map(item => (
          <button
            key={item.key}
            type="button"
            onClick={() => onLegendClick?.(item.key)}
            aria-pressed={item.active}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              cursor: 'pointer',
              opacity: item.active ? 1 : 0.35,
              userSelect: 'none',
              background: 'none',
              border: 'none',
              borderRadius: 0,
              padding: 0,
              fontFamily: 'inherit',
              lineHeight: 'inherit',
              textAlign: 'left',
            }}
            title={item.active ? `Ocultar ${item.key}` : `Mostrar ${item.key}`}
          >
            <span style={{ display: 'inline-block', width: 10, height: 10, background: item.color, borderRadius: '50%', border: '1px solid #bbb', opacity: item.active ? 1 : 0.35 }} />
            <span style={{ color: '#222', fontSize: 10, fontWeight: 600, textDecoration: item.active ? 'none' : 'line-through' }}>{item.key}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
