import * as d3 from 'd3';
import { useEffect, useMemo, useRef, useState } from 'react';
import { nombreFinanciadorCorto, normalizaAcreedor } from '../../lib/acreedores';
import { normalizarNombre } from '../../lib/format';
import { loadGeoJson, RUTAS_MUNICIPIOS } from '../../lib/geo';
import { CATEGORICAS, COLOR_ACREEDOR, duracion, fmtM, fmtUsdM, GRIS_OTROS, RAMPA_ROJA, SIN_DATO, TINTA } from '../../lib/tema';
import Leyenda from '../ui/Leyenda';
import { centroDe, crearTooltip } from './tooltip';

const URL_ESTADOS = '/geojson/Estados/br_states.json';
const ORDEN_ACREEDORES = ['FONPLATA', 'BID', 'CAF', 'Caixa'];

/** Índice nombre normalizado → registro (gana el primero). */
function indexarPorEnte(registros) {
  const index = new Map();
  for (const r of registros) {
    const key = normalizarNombre(r.ente);
    if (!index.has(key)) index.set(key, r);
  }
  return index;
}

/** Nombre a mostrar y categoría de color de un financiador. */
function financiador(nombre) {
  const corto = normalizaAcreedor(nombre);
  return {
    nombre: corto || nombreFinanciadorCorto(nombre),
    categoria: COLOR_ACREEDOR[corto] ? corto : 'Otros',
  };
}

function LeyendaMontos({ colorScale, onHover }) {
  const [min, max] = colorScale.domain();
  const cortes = [min, ...colorScale.thresholds(), max];
  const items = RAMPA_ROJA.map((color, i) => ({
    key: i,
    color,
    forma: 'rect',
    label: `${fmtM(cortes[i] / 1e6)} – ${fmtM(cortes[i + 1] / 1e6)}`,
  }));
  return <Leyenda items={items} onHover={onHover} label="Monto aprobado (USD)" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }} />;
}

/**
 * Mapa de Brasil por estado (clic o Enter para ver sus municipios) coloreado
 * por monto, financiador principal o sector principal según `mapaTipo`.
 * `estado` y `onEstadoChange` controlan el nivel (null = Brasil).
 */
export default function MapaBrasil({ width = 600, height = 400, valoresEnte = [], mapaTipo = 'montos', estado, onEstadoChange }) {
  const svgRef = useRef(null);
  const [estadosGeo, setEstadosGeo] = useState(null);
  const [municipiosCargados, setMunicipiosCargados] = useState(null);
  const [resaltado, setResaltado] = useState(null);
  const municipiosGeo = estado && municipiosCargados?.id === estado.id ? municipiosCargados.geojson : null;

  useEffect(() => {
    let active = true;
    loadGeoJson(URL_ESTADOS).then(geo => active && setEstadosGeo(geo), err => console.error('No se pudo cargar el mapa de estados', err));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!estado) return undefined;
    let active = true;
    loadGeoJson(RUTAS_MUNICIPIOS[estado.id]).then(
      geojson => active && setMunicipiosCargados({ id: estado.id, geojson }),
      err => console.error(`No se pudo cargar el mapa de municipios de ${estado.id}`, err),
    );
    return () => { active = false; };
  }, [estado]);

  // Escape vuelve a Brasil.
  useEffect(() => {
    if (!estado) return undefined;
    const onKey = e => { if (e.key === 'Escape') onEstadoChange(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [estado, onEstadoChange]);

  const { indexTodos, indexConGarantia, sectoresTop, dominioEstados } = useMemo(() => {
    const totales = valoresEnte.map(v => v.total_usd).filter(v => v != null);
    const conteoSectores = d3.rollups(valoresEnte.filter(v => v.top_sectores?.length), v => v.length, v => v.top_sectores[0].sector)
      .sort((a, b) => b[1] - a[1]);
    return {
      indexTodos: indexarPorEnte(valoresEnte),
      indexConGarantia: indexarPorEnte(valoresEnte.filter(v => v.garantia_soberana === 'Si')),
      sectoresTop: conteoSectores.slice(0, CATEGORICAS.length).map(([s]) => s),
      dominioEstados: [d3.min(totales), d3.max(totales)],
    };
  }, [valoresEnte]);

  const geo = estado ? municipiosGeo : estadosGeo;
  const esEstados = !estado;
  const nombreDe = useMemo(() => (esEstados ? d => d.properties?.Estado : d => d.properties?.name), [esEstados]);

  const dominio = useMemo(() => {
    if (esEstados || !municipiosGeo) return dominioEstados;
    const valores = municipiosGeo.features
      .map(f => indexConGarantia.get(normalizarNombre(f.properties?.name))?.total_usd)
      .filter(v => v != null);
    return [d3.min(valores), d3.max(valores)];
  }, [esEstados, municipiosGeo, dominioEstados, indexConGarantia]);

  const colorScale = useMemo(
    () => d3.scaleQuantize().domain([dominio[0] || 0, dominio[1] || 1]).range(RAMPA_ROJA),
    [dominio],
  );

  // Categoría (para colorear y resaltar desde la leyenda) y color de cada área.
  const clasificar = useMemo(() => {
    const totalDe = nombre => indexConGarantia.get(normalizarNombre(nombre))?.total_usd ?? null;
    return nombre => {
      const total = totalDe(nombre);
      if (total == null) return { categoria: null, color: SIN_DATO, total };
      if (mapaTipo === 'montos') {
        const color = colorScale(total);
        return { categoria: RAMPA_ROJA.indexOf(color), color, total };
      }
      const registro = indexTodos.get(normalizarNombre(nombre));
      if (mapaTipo === 'financiador') {
        const principal = registro?.top_financiadores?.[0];
        if (!principal) return { categoria: null, color: SIN_DATO, total };
        const { categoria } = financiador(principal.nombre_acreedor);
        return { categoria, color: COLOR_ACREEDOR[categoria] || GRIS_OTROS, total };
      }
      const sector = registro?.top_sectores?.[0]?.sector;
      if (!sector) return { categoria: null, color: SIN_DATO, total };
      const idx = sectoresTop.indexOf(sector);
      return { categoria: idx >= 0 ? sector : 'Otros', color: idx >= 0 ? CATEGORICAS[idx] : GRIS_OTROS, total };
    };
  }, [mapaTipo, colorScale, indexTodos, indexConGarantia, sectoresTop]);

  // Ítems de la leyenda categórica: solo las categorías que aparecen en este nivel.
  const leyendaCategorias = useMemo(() => {
    if (!geo || mapaTipo === 'montos') return [];
    const presentes = new Map();
    for (const f of geo.features) {
      const { categoria } = clasificar(nombreDe(f));
      if (categoria) presentes.set(categoria, (presentes.get(categoria) || 0) + 1);
    }
    const orden = mapaTipo === 'financiador' ? ORDEN_ACREEDORES : sectoresTop;
    const colores = mapaTipo === 'financiador' ? COLOR_ACREEDOR : Object.fromEntries(sectoresTop.map((s, i) => [s, CATEGORICAS[i]]));
    const items = orden.filter(k => presentes.has(k)).map(k => ({ key: k, label: k, color: colores[k], forma: 'rect' }));
    if (presentes.has('Otros')) items.push({ key: 'Otros', label: mapaTipo === 'financiador' ? 'Otros financiadores' : 'Otros sectores', color: GRIS_OTROS, forma: 'rect' });
    return items;
  }, [geo, mapaTipo, clasificar, nombreDe, sectoresTop]);

  useEffect(() => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    if (!geo) return undefined;

    const tooltip = crearTooltip();
    const projection = d3.geoMercator().fitExtent([[4, 4], [width - 4, height - 4]], geo);
    const strokeBase = esEstados ? 0.8 : 0.35;
    const capa = svg.append('g').attr('opacity', esEstados ? 1 : 0);
    if (!esEstados) capa.transition().duration(duracion(350)).attr('opacity', 1);

    const areas = capa.selectAll('path')
      .data(geo.features)
      .join('path')
      .attr('class', 'area-mapa')
      .attr('d', d3.geoPath().projection(projection))
      .attr('fill', d => clasificar(nombreDe(d)).color)
      .attr('stroke', '#fff')
      .attr('stroke-width', strokeBase)
      .attr('stroke-linejoin', 'round');

    function contenido(d) {
      const nombre = nombreDe(d);
      const { total } = clasificar(nombre);
      const registro = indexTodos.get(normalizarNombre(nombre));
      const filas = [{ valor: total != null ? fmtUsdM(total) : 'Sin operaciones', etiqueta: total != null ? 'Monto aprobado' : '' }];
      if (mapaTipo === 'financiador' && registro?.top_financiadores?.length) {
        [...registro.top_financiadores].sort((a, b) => b.total_usd - a.total_usd).slice(0, 5).forEach(f => {
          const fin = financiador(f.nombre_acreedor);
          filas.push({ color: COLOR_ACREEDOR[fin.categoria] || GRIS_OTROS, forma: 'rect', valor: fmtUsdM(f.total_usd), etiqueta: fin.nombre });
        });
      }
      if (mapaTipo === 'sectores' && registro?.top_sectores?.length) {
        [...registro.top_sectores].sort((a, b) => b.total_usd - a.total_usd).slice(0, 5).forEach(s => {
          const idx = sectoresTop.indexOf(s.sector);
          filas.push({ color: idx >= 0 ? CATEGORICAS[idx] : GRIS_OTROS, forma: 'rect', valor: fmtUsdM(s.total_usd), etiqueta: s.sector });
        });
      }
      return {
        titulo: nombre,
        subtitulo: esEstados ? 'Estado · clic para ver sus municipios' : `Municipio · ${estado.nombre}`,
        filas,
      };
    }

    function entrar(event, d) {
      d3.select(this).raise().attr('stroke', TINTA.primaria).attr('stroke-width', esEstados ? 1.8 : 1.2);
      const punto = event?.clientX != null ? { x: event.clientX, y: event.clientY } : centroDe(this);
      tooltip.show({ ...punto, ...contenido(d) });
    }
    function salir() {
      d3.select(this).attr('stroke', '#fff').attr('stroke-width', strokeBase);
      tooltip.hide();
    }
    areas.on('pointermove', entrar).on('pointerleave', salir);

    if (esEstados) {
      const abrir = d => { if (RUTAS_MUNICIPIOS[d.id]) onEstadoChange({ id: d.id, nombre: d.properties?.Estado || d.id }); };
      areas
        .style('cursor', 'pointer')
        .attr('tabindex', 0)
        .attr('role', 'button')
        .attr('class', 'area-mapa foco-grafico')
        .attr('aria-label', d => {
          const { total } = clasificar(nombreDe(d));
          return `${nombreDe(d)}: ${total != null ? fmtUsdM(total) : 'sin operaciones'}. Enter para ver sus municipios`;
        })
        .on('click', (event, d) => { tooltip.hide(); abrir(d); })
        .on('keydown', (event, d) => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); tooltip.hide(); abrir(d); }
        })
        .on('focus', entrar)
        .on('blur', salir);
    }

    return () => tooltip.destroy();
  }, [geo, esEstados, estado, nombreDe, width, height, clasificar, indexTodos, mapaTipo, sectoresTop, onEstadoChange]);

  // Resaltado desde la leyenda: atenúa las áreas de otras categorías.
  useEffect(() => {
    d3.select(svgRef.current).selectAll('path.area-mapa')
      .transition('resaltado').duration(duracion(150))
      .attr('opacity', d => (resaltado == null || clasificar(nombreDe(d)).categoria === resaltado ? 1 : 0.22));
  }, [resaltado, clasificar, nombreDe, geo]);

  return (
    <div style={{ position: 'relative', width, height }}>
      <svg ref={svgRef} width={width} height={height} role="group" aria-label={estado ? `Municipios de ${estado.nombre}` : 'Estados de Brasil'} style={{ display: 'block' }} />
      {estado && (
        <nav aria-label="Nivel del mapa" style={{ position: 'absolute', top: 4, left: 4, display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, background: 'rgba(255,255,255,0.92)', borderRadius: 8, padding: '4px 10px', boxShadow: '0 1px 6px rgba(0,0,0,0.08)' }}>
          <button type="button" onClick={() => onEstadoChange(null)} style={{ font: 'inherit', fontWeight: 600, color: '#c1121f', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
            Brasil
          </button>
          <span aria-hidden="true" style={{ color: TINTA.secundaria }}>›</span>
          <span aria-current="page" style={{ color: TINTA.primaria, fontWeight: 600 }}>{estado.nombre}</span>
          {!municipiosGeo && <span style={{ color: TINTA.secundaria }}>cargando…</span>}
        </nav>
      )}
      <div style={{ position: 'absolute', bottom: 4, left: 4, background: 'rgba(255,255,255,0.94)', borderRadius: 8, boxShadow: '0 1px 6px rgba(0,0,0,0.08)', padding: '8px 12px', maxWidth: 260 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: TINTA.primaria, marginBottom: 4 }}>
          {mapaTipo === 'montos' ? 'Monto aprobado (USD)' : mapaTipo === 'financiador' ? 'Financiador principal' : 'Sector principal'}
        </div>
        {mapaTipo === 'montos'
          ? <LeyendaMontos colorScale={colorScale} onHover={setResaltado} />
          : <Leyenda items={leyendaCategorias} onHover={setResaltado} label="Categorías del mapa" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }} />}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: TINTA.secundaria, marginTop: 4 }}>
          <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 3, background: SIN_DATO, display: 'inline-block' }} />
          Sin operaciones
        </div>
      </div>
    </div>
  );
}
