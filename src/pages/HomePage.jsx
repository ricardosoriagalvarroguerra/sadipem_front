import * as d3 from 'd3';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FaSearch } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/layout/TopBar';
import useWindowSize from '../hooks/useWindowSize';
import { FONDO, ROJO } from '../lib/config';
import { crearTooltip, centroDe } from '../components/charts/tooltip';
import { loadGeoJson } from '../lib/geo';
import { URL_SUDAMERICA } from '../lib/precarga';

const GRIS_PAIS = '#e3e3e3';
const GRIS_PAIS_HOVER = '#cfcfcf';
const BRASIL_REPOSO = '#f6aca3';
const esBrasil = d => d.properties.admin === 'Brazil' || d.properties.admin === 'Brasil';

const NOMBRES = {
  AR: 'Argentina', BO: 'Bolivia', BR: 'Brasil', CL: 'Chile', CO: 'Colombia', EC: 'Ecuador',
  FK: 'Islas Malvinas', GY: 'Guyana', PY: 'Paraguay', PE: 'Perú', SR: 'Surinam', UY: 'Uruguay', VE: 'Venezuela',
};
const nombrePais = d => NOMBRES[d.properties.iso_a2] || d.properties.admin;

/** Mapa de Sudamérica; Brasil (el único país con datos) va destacado y al hacer clic se entra. */
function MapaSudamerica({ size, seleccionado, onSelectBrasil }) {
  const ref = useRef(null);
  const [geoData, setGeoData] = useState(null);

  useEffect(() => {
    let active = true;
    loadGeoJson(URL_SUDAMERICA).then(
      data => active && setGeoData(data),
      err => console.error('No se pudo cargar el mapa de Sudamérica', err),
    );
    return () => { active = false; };
  }, []);

  // Se dibuja una vez; el hover cambia solo el color del país.
  useEffect(() => {
    if (!geoData) return undefined;
    const g = d3.select(ref.current).select('#paises');
    g.selectAll('*').remove();
    const tooltip = crearTooltip();
    const projection = d3.geoMercator().scale(300).center([-60, -15]).translate([260, 220]);
    const reposo = d => (esBrasil(d) ? BRASIL_REPOSO : GRIS_PAIS);
    const paises = g.selectAll('path')
      .data(geoData.features)
      .join('path')
      .attr('class', d => (esBrasil(d) ? 'pais-brasil foco-grafico' : null))
      .attr('d', d3.geoPath().projection(projection))
      .attr('fill', reposo)
      .attr('stroke', '#fff')
      .attr('stroke-width', 0.6)
      .style('cursor', d => (esBrasil(d) ? 'pointer' : 'default'));

    function entrar(event, d) {
      d3.select(this).attr('fill', esBrasil(d) ? ROJO : GRIS_PAIS_HOVER);
      const punto = event?.clientX != null ? { x: event.clientX, y: event.clientY } : centroDe(this);
      tooltip.show({ ...punto, titulo: nombrePais(d), subtitulo: esBrasil(d) ? 'Clic para comenzar' : 'Próximamente' });
    }
    function salir(event, d) {
      d3.select(this).attr('fill', reposo(d));
      tooltip.hide();
    }
    paises.on('pointermove', entrar).on('pointerleave', salir);
    paises.filter(esBrasil)
      .attr('tabindex', 0)
      .attr('role', 'button')
      .attr('aria-label', 'Brasil: comenzar')
      .on('click', () => onSelectBrasil())
      .on('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelectBrasil(); }
      })
      .on('focus', entrar)
      .on('blur', salir);
    return () => tooltip.destroy();
  }, [geoData, onSelectBrasil]);

  // Brasil queda en rojo una vez elegido.
  useEffect(() => {
    d3.select(ref.current).selectAll('path.pais-brasil').attr('fill', seleccionado ? ROJO : BRASIL_REPOSO);
  }, [seleccionado, geoData]);

  return (
    <svg ref={ref} viewBox="0 0 520 520" width={size} height={size} style={{ background: 'none' }} role="group" aria-label="Mapa de Sudamérica">
      <circle cx="250" cy="260" r="240" fill="none" stroke="#c2c2c2" strokeWidth="0.8" />
      <g id="paises" />
    </svg>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const seleccionarBrasil = useCallback(() => setSearch('Brasil'), []);
  const comenzar = useCallback(() => navigate('/brasil'), [navigate]);
  const { width: windowWidth, height: windowHeight, isMobile } = useWindowSize();
  // El mapa crece con la pantalla: ~36% del ancho, sin pasar del alto disponible.
  const mapWidth = isMobile
    ? Math.min(520, windowWidth - 40)
    : Math.round(Math.max(320, Math.min(760, windowWidth * 0.36, (windowHeight - 72) * 0.85)));
  const buscado = search.trim().toLowerCase();
  const brasilSeleccionado = buscado.includes('brasil');
  const mostrarSugerencia = buscado && 'brasil'.startsWith(buscado) && buscado !== 'brasil';
  // Otro país: se avisa que por ahora solo hay datos de Brasil.
  const sinDatos = buscado.length >= 2 && !'brasil'.startsWith(buscado) && !brasilSeleccionado;

  return (
    <div style={{
      minHeight: '100vh',
      width: '100%',
      boxSizing: 'border-box',
      background: FONDO,
      position: 'relative',
      fontFamily: 'Segoe UI, Arial, sans-serif',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      padding: '0 2.5rem',
    }}>
      <TopBar />
      <div style={{
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        maxWidth: 'min(1600px, 100%)',
        margin: '0 auto',
        zIndex: 2,
        gap: isMobile ? 16 : 32,
        position: 'relative',
      }}>
        {/* Columna izquierda: título, buscador y botón */}
        <div style={{ flex: 1, minWidth: isMobile ? '100%' : 320, maxWidth: isMobile ? '100%' : '31rem', paddingRight: isMobile ? 0 : 32 }}>
          <h1 style={{ color: ROJO, fontWeight: 700, fontSize: '2.5rem', marginBottom: 16 }}>Contexto estratégico</h1>
          <div style={{ marginBottom: 24, position: 'relative', maxWidth: '20rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', background: '#fff', border: `2px solid ${ROJO}`, borderRadius: 8, boxShadow: '0 2px 8px rgba(193, 18, 31, 0.06)', padding: '0.5rem 1rem' }}>
              <FaSearch style={{ color: ROJO, marginRight: 8 }} aria-hidden="true" />
              <input
                type="text"
                placeholder="Buscar país..."
                aria-label="Buscar país"
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && (brasilSeleccionado || mostrarSugerencia)) comenzar(); }}
                style={{
                  border: 'none',
                  outline: 'none',
                  fontSize: '1rem',
                  color: ROJO,
                  background: 'transparent',
                  width: '100%',
                  fontWeight: 500,
                  letterSpacing: '0.01em',
                }}
              />
            </div>
            {mostrarSugerencia && (
              <button
                type="button"
                onClick={seleccionarBrasil}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: '100%',
                  background: '#fff',
                  border: `1px solid ${ROJO}`,
                  borderTop: 'none',
                  borderRadius: '0 0 8px 8px',
                  zIndex: 10,
                  cursor: 'pointer',
                  color: ROJO,
                  fontWeight: 500,
                  fontSize: '1rem',
                  lineHeight: 'inherit',
                  textAlign: 'left',
                  padding: '0.5rem 1rem',
                }}
              >
                Brasil
              </button>
            )}
            {sinDatos && (
              <p role="status" style={{ position: 'absolute', top: '100%', left: 0, margin: '6px 0 0', fontSize: '0.9rem', color: '#77777c' }}>
                Por ahora solo hay datos de Brasil.
              </p>
            )}
          </div>
          <p style={{ fontSize: '1.15rem', color: '#333', margin: '1.5rem 0 2.5rem' }}>
            Visualización interactiva de datos de deuda pública subnacional en Brasil y Sudamérica.<br />
            Explora la información seleccionando el país en el mapa o buscador.
          </p>
          {/* Brasil es el único país con datos: el botón siempre lleva ahí (antes
              se veía desteñido hasta elegir Brasil y parecía roto). */}
          <button
            type="button"
            className="boton-primario"
            onClick={comenzar}
            style={{ fontSize: '1.05rem', padding: '0.7rem 2rem', marginTop: 16, cursor: 'pointer' }}
          >
            Comenzar
          </button>
        </div>
        {/* Columna derecha: mapa de Sudamérica */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', minWidth: isMobile ? '100%' : mapWidth, position: 'relative' }}>
          <MapaSudamerica size={mapWidth} seleccionado={brasilSeleccionado} onSelectBrasil={comenzar} />
        </div>
      </div>
    </div>
  );
}
