import * as d3 from 'd3';
import { useEffect, useMemo, useRef, useState } from 'react';
import { COLOR_FINANCIADOR, nombreFinanciadorCorto } from '../../lib/acreedores';
import { escapeHtml, formatMillones, normalizarNombre } from '../../lib/format';
import { loadGeoJson, RUTAS_MUNICIPIOS } from '../../lib/geo';

const URL_ESTADOS = '/geojson/Estados/br_states.json';
const SIN_DATO = '#d3d3d3';

// Escala de colores del modo Montos.
const COLORES_MONTOS = ['#ffe5e5', '#ffb3b3', '#ff6666', '#ff1a1a', '#b30000'];
// Colores para financiadores sin color fijo.
const COLORES_FINANCIADOR = [
  '#c1121f', '#ffb703', '#003049', '#0466c8', '#008000', '#ff7d00', '#a020f0',
  '#e377c2', '#7f7f7f', '#bcbd22', '#17becf', '#4daf4a', '#984ea3', '#e41a1c', '#377eb8',
];
const COLORES_SECTOR = [
  '#4b5563', '#2563eb', '#059669', '#b45309', '#64748b', '#334155', '#7c3aed', '#be185d',
  '#0e7490', '#a16207', '#365314', '#78350f', '#0369a1', '#52525b', '#a21caf',
];

/** Índice nombre normalizado → registro (gana el primero, como el `find` original). */
function indexarPorEnte(registros) {
  const index = new Map();
  for (const r of registros) {
    const key = normalizarNombre(r.ente);
    if (!index.has(key)) index.set(key, r);
  }
  return index;
}

/** Asigna colores por orden de aparición: fijos para los conocidos, paleta para el resto. */
function construirColores(valoresEnte) {
  const financiadores = [...new Set(valoresEnte.flatMap(v => (v.top_financiadores || []).map(f => nombreFinanciadorCorto(f.nombre_acreedor))))];
  const fijos = new Set(Object.values(COLOR_FINANCIADOR));
  const disponibles = COLORES_FINANCIADOR.filter(c => !fijos.has(c));
  const colorFinMap = {};
  let idx = 0;
  for (const f of financiadores) {
    colorFinMap[f] = COLOR_FINANCIADOR[f] || disponibles[idx++ % disponibles.length];
  }

  const sectores = [...new Set(valoresEnte.flatMap(v => (v.top_sectores || []).map(s => s.sector)))];
  const colorSectorMap = {};
  sectores.forEach((s, i) => { colorSectorMap[s] = COLORES_SECTOR[i % COLORES_SECTOR.length]; });

  return { colorFinMap, colorSectorMap };
}

function tooltipHtml(nombre, mapaTipo, { totalUSD, registro, colorFinMap, colorSectorMap }) {
  let html = `<b>${escapeHtml(nombre)}</b><br/>`;
  if (mapaTipo === 'montos') {
    if (totalUSD != null) html += `Total USD: $${formatMillones(totalUSD)}M`;
  } else if (mapaTipo === 'financiador') {
    if (registro?.top_financiadores?.length) {
      html += '<b>Top 5 Financiadores:</b><br/>';
      registro.top_financiadores.slice(0, 5).sort((a, b) => b.total_usd - a.total_usd).forEach(f => {
        const corto = nombreFinanciadorCorto(f.nombre_acreedor);
        html += `<span style='color:${colorFinMap[corto]};font-weight:600'>${escapeHtml(corto)}</span>: $${formatMillones(f.total_usd)}M<br/>`;
      });
    } else {
      html += 'Sin datos de financiadores';
    }
  } else if (mapaTipo === 'sectores') {
    if (registro?.top_sectores?.length) {
      html += '<b>Top 5 Sectores:</b><br/>';
      registro.top_sectores.slice(0, 5).sort((a, b) => b.total_usd - a.total_usd).forEach(s => {
        html += `<span style='color:${colorSectorMap[s.sector]};font-weight:600'>${escapeHtml(s.sector)}</span>: $${formatMillones(s.total_usd)}M<br/>`;
      });
    } else {
      html += 'Sin datos de sectores';
    }
  }
  return html;
}

const legendBoxStyle = {
  position: 'absolute', bottom: 6, left: 18, background: 'rgba(255,255,255,0.95)', borderRadius: 8,
  boxShadow: '0 2px 8px #0001', padding: '4px 14px', zIndex: 20, display: 'flex', flexDirection: 'column',
  alignItems: 'flex-start', fontSize: 13,
};

function LeyendaMontos({ min, max }) {
  const fmt = v => (v !== null ? v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '');
  return (
    <div style={legendBoxStyle}>
      <div style={{ fontWeight: 600, marginBottom: 2, color: '#111' }}>Escala Montos (USD millones)</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 0 }}>
        {COLORES_MONTOS.map((c, i) => (
          <div key={c} style={{ width: 32, height: 9, background: c, borderRadius: 2, border: '1px solid #ccc', marginRight: i < COLORES_MONTOS.length - 1 ? 2 : 0 }} />
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', width: COLORES_MONTOS.length * 32 + (COLORES_MONTOS.length - 1) * 2, marginTop: 1 }}>
        <span style={{ color: '#444' }}>{fmt(min)}</span>
        <span style={{ color: '#444' }}>{fmt(max)}</span>
      </div>
    </div>
  );
}

function LeyendaColores({ titulo, colores }) {
  const items = Object.keys(colores);
  if (items.length === 0) return null;
  return (
    <div style={{ ...legendBoxStyle, maxWidth: 220 }}>
      <div style={{ fontWeight: 600, marginBottom: 2, color: '#111' }}>{titulo}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, maxHeight: 120, overflowY: 'auto' }}>
        {items.map(item => (
          <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 1 }}>
            <span style={{ display: 'inline-block', width: 18, height: 10, background: colores[item], borderRadius: 2, border: '1px solid #ccc' }} />
            <span style={{ color: '#333', fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 160 }}>{item}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Mapa de Brasil por estado (clic para ver sus municipios), coloreado por
 * monto, financiador principal o sector principal según `mapaTipo`.
 */
export default function MapaBrasil({ width = 600, height = 400, valoresEnte = [], mapaTipo = 'montos' }) {
  const svgRef = useRef(null);
  const tooltipRef = useRef(null);
  const [estadosGeo, setEstadosGeo] = useState(null);
  const [estadoSeleccionado, setEstadoSeleccionado] = useState(null);
  const [municipiosCargados, setMunicipiosCargados] = useState(null);
  const municipiosGeo = estadoSeleccionado && municipiosCargados?.id === estadoSeleccionado.id ? municipiosCargados.geojson : null;

  useEffect(() => {
    let active = true;
    loadGeoJson(URL_ESTADOS).then(geo => active && setEstadosGeo(geo), err => console.error('No se pudo cargar el mapa de estados', err));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!estadoSeleccionado) return undefined;
    let active = true;
    const { id } = estadoSeleccionado;
    loadGeoJson(RUTAS_MUNICIPIOS[id]).then(
      geojson => active && setMunicipiosCargados({ id, geojson }),
      err => console.error(`No se pudo cargar el mapa de municipios de ${id}`, err),
    );
    return () => { active = false; };
  }, [estadoSeleccionado]);

  // Búsquedas y colores derivados de los datos: se calculan una vez por respuesta.
  const { indexTodos, indexConGarantia, colorFinMap, colorSectorMap, dominioEstados } = useMemo(() => {
    const totales = valoresEnte.map(v => v.total_usd).filter(v => v != null);
    return {
      indexTodos: indexarPorEnte(valoresEnte),
      indexConGarantia: indexarPorEnte(valoresEnte.filter(v => v.garantia_soberana === 'Si')),
      ...construirColores(valoresEnte),
      dominioEstados: [d3.min(totales), d3.max(totales)],
    };
  }, [valoresEnte]);

  const dominioMunicipios = useMemo(() => {
    if (!municipiosGeo) return [undefined, undefined];
    const valores = municipiosGeo.features
      .map(f => indexConGarantia.get(normalizarNombre(f.properties?.name))?.total_usd)
      .filter(v => v != null);
    return [d3.min(valores), d3.max(valores)];
  }, [municipiosGeo, indexConGarantia]);

  const [minUSD, maxUSD] = municipiosGeo ? dominioMunicipios : dominioEstados;

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    const geo = estadoSeleccionado ? municipiosGeo : estadosGeo;
    if (!geo) return undefined;

    const esEstados = !estadoSeleccionado;
    const getTotalUSD = nombre => indexConGarantia.get(normalizarNombre(nombre))?.total_usd ?? null;
    const nombreDe = d => (esEstados ? d.properties?.Estado : d.properties?.name);
    const colorScale = d3.scaleQuantize().domain([minUSD || 0, maxUSD || 1]).range(COLORES_MONTOS);
    const tooltip = d3.select(tooltipRef.current);
    const container = svgRef.current.parentElement;
    const strokeWidth = esEstados ? 1.2 : 0.7;

    function colorDe(nombre) {
      if (mapaTipo === 'montos') {
        const total = getTotalUSD(nombre);
        return total != null ? colorScale(total) : SIN_DATO;
      }
      const registro = indexTodos.get(normalizarNombre(nombre));
      if (mapaTipo === 'financiador') {
        const principal = registro?.top_financiadores?.[0];
        return (principal && colorFinMap[nombreFinanciadorCorto(principal.nombre_acreedor)]) || SIN_DATO;
      }
      if (mapaTipo === 'sectores') {
        const principal = registro?.top_sectores?.[0];
        return (principal && colorSectorMap[principal.sector]) || SIN_DATO;
      }
      return SIN_DATO;
    }

    const projection = d3.geoMercator().fitSize([width, height], geo);
    const paths = svg.selectAll('path')
      .data(geo.features)
      .join('path')
      .attr('d', d3.geoPath().projection(projection))
      .attr('fill', d => colorDe(nombreDe(d)))
      .attr('stroke', '#000')
      .attr('stroke-width', strokeWidth)
      .attr('opacity', d => (getTotalUSD(nombreDe(d)) != null ? 1 : 0.12))
      .on('mousemove', function onMove(event, d) {
        const rect = container.getBoundingClientRect();
        const nombre = nombreDe(d);
        tooltip
          .style('display', 'block')
          .style('left', `${event.clientX - rect.left + 16}px`)
          .style('top', `${event.clientY - rect.top - 24}px`)
          .html(tooltipHtml(nombre, mapaTipo, {
            totalUSD: getTotalUSD(nombre),
            registro: indexTodos.get(normalizarNombre(nombre)),
            colorFinMap,
            colorSectorMap,
          }));
        d3.select(this).attr('stroke-width', esEstados ? 3 : 2);
      })
      .on('mouseleave', function onLeave() {
        tooltip.style('display', 'none');
        d3.select(this).attr('stroke-width', strokeWidth);
      });

    if (esEstados) {
      paths
        .style('cursor', 'pointer')
        .on('click', (event, d) => {
          if (RUTAS_MUNICIPIOS[d.id]) setEstadoSeleccionado({ id: d.id, nombre: d.properties?.Estado || d.id });
        });
    }

    return () => { tooltip.style('display', 'none'); };
  }, [estadosGeo, municipiosGeo, estadoSeleccionado, width, height, mapaTipo, indexTodos, indexConGarantia, colorFinMap, colorSectorMap, minUSD, maxUSD]);

  return (
    <div style={{ position: 'relative', width, height }}>
      {mapaTipo === 'montos' && <LeyendaMontos min={minUSD ? minUSD / 1e6 : 0} max={maxUSD ? maxUSD / 1e6 : 0} />}
      {mapaTipo === 'financiador' && <LeyendaColores titulo="Financiador principal" colores={colorFinMap} />}
      {mapaTipo === 'sectores' && <LeyendaColores titulo="Sector principal" colores={colorSectorMap} />}
      <svg ref={svgRef} width={width} height={height} style={{ display: 'block' }} />
      <div ref={tooltipRef} style={{ position: 'absolute', pointerEvents: 'none', display: 'none', background: '#fff', color: '#111', borderRadius: 6, padding: '7px 14px', fontSize: 12, zIndex: 1000, minWidth: 60, boxShadow: '0 2px 8px #0002', fontWeight: 500, border: '1px solid #bbb' }} />
      {estadoSeleccionado && (
        <button
          type="button"
          onClick={() => setEstadoSeleccionado(null)}
          style={{ position: 'absolute', top: 16, left: 16, zIndex: 10, background: '#fff', color: '#c1121f', border: '1px solid #c1121f', borderRadius: 6, padding: '6px 18px', fontWeight: 600, cursor: 'pointer', fontSize: 15, boxShadow: '0 2px 8px #0001' }}
        >
          Estados
        </button>
      )}
    </div>
  );
}
