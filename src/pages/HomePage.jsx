import * as d3 from 'd3';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FaSearch } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import TopBar from '../components/layout/TopBar';
import useWindowSize from '../hooks/useWindowSize';
import { FONDO, ROJO } from '../lib/config';
import { loadGeoJson } from '../lib/geo';

const GRIS_PAIS = '#e0e0e0';
const esBrasil = d => d.properties.admin === 'Brazil' || d.properties.admin === 'Brasil';

/** Mapa de Sudamérica; solo Brasil es clicable. */
function MapaSudamerica({ size, onSelectBrasil }) {
  const ref = useRef(null);
  const [geoData, setGeoData] = useState(null);

  useEffect(() => {
    let active = true;
    loadGeoJson('/geojson/southamerica.json').then(
      data => active && setGeoData(data),
      err => console.error('No se pudo cargar el mapa de Sudamérica', err),
    );
    return () => { active = false; };
  }, []);

  // Se dibuja una vez; el hover cambia solo el color del país (antes redibujaba todo el mapa).
  useEffect(() => {
    if (!geoData) return;
    const g = d3.select(ref.current).select('#paises');
    g.selectAll('*').remove();
    const projection = d3.geoMercator().scale(300).center([-60, -15]).translate([260, 220]);
    g.selectAll('path')
      .data(geoData.features)
      .join('path')
      .attr('d', d3.geoPath().projection(projection))
      .attr('fill', GRIS_PAIS)
      .attr('stroke', '#111')
      .attr('stroke-width', 0.3)
      .style('cursor', d => (esBrasil(d) ? 'pointer' : 'default'))
      .on('click', (event, d) => { if (esBrasil(d)) onSelectBrasil(); })
      .on('mouseenter', function onEnter() { d3.select(this).attr('fill', ROJO); })
      .on('mouseleave', function onLeave() { d3.select(this).attr('fill', GRIS_PAIS); });
  }, [geoData, onSelectBrasil]);

  return (
    <svg ref={ref} viewBox="0 0 520 520" width={size} height={size} style={{ background: 'none' }} role="img" aria-label="Mapa de Sudamérica">
      <circle cx="250" cy="260" r="240" fill="none" stroke="#111" strokeWidth="0.7" />
      <g id="paises" />
    </svg>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const seleccionarBrasil = useCallback(() => setSearch('Brasil'), []);
  const { width: windowWidth, height: windowHeight, isMobile } = useWindowSize();
  // El mapa crece con la pantalla: ~36% del ancho, sin pasar del alto disponible.
  const mapWidth = isMobile
    ? Math.min(520, windowWidth - 40)
    : Math.round(Math.max(320, Math.min(760, windowWidth * 0.36, (windowHeight - 72) * 0.85)));
  const brasilSeleccionado = search.toLowerCase().includes('brasil');
  const mostrarSugerencia = search && 'brasil'.startsWith(search.toLowerCase()) && search.toLowerCase() !== 'brasil';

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
          <h1 style={{ color: ROJO, fontWeight: 700, fontSize: '2.5rem', marginBottom: 16 }}>Contexto Estratégico</h1>
          <div style={{ marginBottom: 24, position: 'relative', maxWidth: '20rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', background: '#fff', border: `2px solid ${ROJO}`, borderRadius: 8, boxShadow: '0 2px 8px rgba(193, 18, 31, 0.06)', padding: '0.5rem 1rem' }}>
              <FaSearch style={{ color: ROJO, marginRight: 8 }} aria-hidden="true" />
              <input
                type="text"
                placeholder="Buscar país..."
                aria-label="Buscar país"
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && brasilSeleccionado) navigate('/brasil'); }}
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
          </div>
          <p style={{ fontSize: '1.15rem', color: '#333', margin: '1.5rem 0 2.5rem' }}>
            Visualización interactiva de datos de deuda pública subnacional en Brasil y Sudamérica.<br />
            Explora la información seleccionando el país en el mapa o buscador.
          </p>
          <button
            type="button"
            disabled={!brasilSeleccionado}
            onClick={() => navigate('/brasil')}
            style={{
              background: ROJO,
              color: '#fff',
              fontWeight: 600,
              fontSize: '1.13rem',
              padding: '0.7rem 2.1rem',
              borderRadius: 8,
              boxShadow: '0 2px 8px rgba(193, 18, 31, 0.10)',
              textDecoration: 'none',
              border: 'none',
              cursor: brasilSeleccionado ? 'pointer' : 'not-allowed',
              letterSpacing: '0.01em',
              marginTop: 16,
              opacity: brasilSeleccionado ? 1 : 0.5,
              transition: 'opacity 0.2s',
            }}
          >
            Comenzar
          </button>
        </div>
        {/* Columna derecha: mapa de Sudamérica */}
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', minWidth: isMobile ? '100%' : mapWidth, position: 'relative' }}>
          <MapaSudamerica size={mapWidth} onSelectBrasil={seleccionarBrasil} />
        </div>
      </div>
    </div>
  );
}
