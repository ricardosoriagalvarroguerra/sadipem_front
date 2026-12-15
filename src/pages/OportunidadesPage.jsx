import { Fragment, useEffect, useState } from 'react';
import { FaChevronDown, FaChevronRight } from 'react-icons/fa';
import SlidePage, { ChartColumn, InfoCard } from '../components/layout/SlidePage';
import { DETALLES, MUNICIPIOS } from '../data/oportunidades';
import useWindowSize from '../hooks/useWindowSize';
import { ROJO } from '../lib/config';

const thStyle = { padding: '8px 6px', fontWeight: 700, color: '#111' };
const tdStyle = { padding: '8px 6px' };
const sinRegistros = <span style={{ color: '#888' }}>No se encontraron registros para este municipio en la base.</span>;

const usdMillones = monto => `USD ${(monto / 1e6).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}M`;

function ListaMontos({ items }) {
  if (!items) return sinRegistros;
  return (
    <ol style={{ margin: '0.2em 0 0.7em 1.2em', padding: 0 }}>
      {items.map((item, i) => (
        <li key={item.nombre + i} style={{ marginBottom: 2 }}>
          {item.nombre} – {usdMillones(item.monto)}
        </li>
      ))}
    </ol>
  );
}

function DetalleMunicipio({ detalle }) {
  return (
    <tr>
      <td colSpan={5} style={{ background: '#f8f8fa', padding: '12px 18px', color: '#333', fontSize: 13, borderBottom: '1px solid #eee' }}>
        <div style={{ padding: '0.2em 0.2em 0.2em 1.2em' }}>
          <b>Top Financiadores:</b><br />
          <ListaMontos items={detalle.financiadores} />
          <b>Top Sectores:</b><br />
          <ListaMontos items={detalle.sectores} />
          <b>Ticket promedio:</b> {detalle.ticket ? usdMillones(detalle.ticket) : <span style={{ color: '#888' }}>No disponible</span>}
        </div>
      </td>
    </tr>
  );
}

/** Tabla de municipios con filas desplegables para ver financiadores y sectores. */
function MejoresMunicipiosTable() {
  const [abiertos, setAbiertos] = useState(() => new Set());
  const toggle = nombre => setAbiertos(prev => {
    const next = new Set(prev);
    if (next.has(nombre)) next.delete(nombre);
    else next.add(nombre);
    return next;
  });

  return (
    <div style={{ width: '100%', height: 570, background: '#fff', borderRadius: 10, boxShadow: '0 4px 24px #0001', padding: '1.2rem 1.2rem', fontSize: 13, overflowY: 'auto', overflowX: 'auto', boxSizing: 'border-box', margin: '0 auto' }}>
      <div style={{ fontWeight: 700, color: ROJO, fontSize: 17, marginBottom: 10, textAlign: 'center', width: '100%' }}>
        Mejores calificaciones por criterios invariables y CAPAG &quot;A&quot;
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ background: '#f7f7f9' }}>
            <th style={{ ...thStyle, textAlign: 'center', width: 36 }} aria-label="Detalles" />
            <th style={{ ...thStyle, textAlign: 'left' }}>Municipio</th>
            <th style={{ ...thStyle, textAlign: 'right' }}>Población</th>
            <th style={{ ...thStyle, textAlign: 'left' }}>Región</th>
            <th style={{ ...thStyle, textAlign: 'right' }}>Espacio endeudamiento</th>
          </tr>
        </thead>
        <tbody>
          {MUNICIPIOS.map(m => {
            const abierto = abiertos.has(m.nombre);
            return (
              <Fragment key={m.nombre}>
                <tr style={{ borderBottom: '1px solid #eee', background: abierto ? '#f3f3f7' : '#fff', transition: 'background 0.18s' }}>
                  <td style={{ ...tdStyle, textAlign: 'center' }}>
                    <button
                      type="button"
                      onClick={() => toggle(m.nombre)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                      aria-expanded={abierto}
                      aria-label={abierto ? `Cerrar detalles de ${m.nombre}` : `Ver detalles de ${m.nombre}`}
                    >
                      {abierto ? <FaChevronDown color={ROJO} size={16} /> : <FaChevronRight color={ROJO} size={16} />}
                    </button>
                  </td>
                  <td style={{ ...tdStyle, fontWeight: 500, color: '#222' }}>{m.nombre}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', color: '#333' }}>{m.poblacion}</td>
                  <td style={{ ...tdStyle, color: '#444' }}>{m.region}</td>
                  <td style={{ ...tdStyle, textAlign: 'right', color: ROJO, fontWeight: 600 }}>{m.endeudamiento}</td>
                </tr>
                {abierto && <DetalleMunicipio detalle={DETALLES[m.nombre]} />}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function OportunidadesPage({ onBack }) {
  const { width: windowWidth, isMobile } = useWindowSize();
  const tableWidth = Math.min(730, windowWidth - (isMobile ? 40 : 200));

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <SlidePage onBack={onBack} navTop={[60, 80]}>
      <InfoCard title="Oportunidades">
        <div style={{ color: '#222', fontSize: '1rem', width: '100%' }}>
          <span style={{ display: 'block', marginTop: '5em', marginBottom: '5em' }}>
            Para <b style={{ color: ROJO }}>FONPLATA</b>, las oportunidades más afines se encuentran en municipios con tickets promedio entre 10 y 50 millones de dólares y sectores como desarrollo urbano, transporte y agua. <b>Marabá</b> resalta como el caso más atractivo por monto y sector. Otros municipios como <b>Valinhos</b>, <b>Vilhena</b> y <b>Ponta Grossa</b> también presentan potencial, aunque sus tickets individuales son algo menores.
          </span>
          <span style={{ display: 'block', marginTop: '5em', marginBottom: '5em', color: '#888', fontSize: '0.91em' }}>
            Cabe aclarar que este análisis no constituye una sugerencia de inversión, sino una descripción de los municipios que presentan mayor afinidad con el perfil operativo y el rol que juega FONPLATA en el mercado regional de financiamiento al desarrollo.
          </span>
        </div>
      </InfoCard>

      <ChartColumn marginTop={[20, '3.7rem']} style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: tableWidth, height: 600, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888', fontSize: '1.2rem', background: 'transparent', overflow: 'hidden', boxSizing: 'border-box', margin: '0 auto' }}>
          <MejoresMunicipiosTable />
        </div>
      </ChartColumn>
    </SlidePage>
  );
}
