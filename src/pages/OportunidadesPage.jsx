import { Fragment, useEffect, useMemo, useState } from 'react';
import { FaChevronDown, FaChevronRight } from 'react-icons/fa';
import SlidePage, { ChartArea, ChartColumn, InfoCard } from '../components/layout/SlidePage';
import { DETALLES, MUNICIPIOS } from '../data/oportunidades';
import { ROJO } from '../lib/config';
import { TINTA } from '../lib/tema';

const REGIONES = ['Todas', 'Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];
const COLUMNAS = [
  { key: 'nombre', label: 'Municipio' },
  { key: 'habitantes', label: 'Población', numeric: true },
  { key: 'region', label: 'Región' },
  { key: 'endeudamiento', label: 'Espacio de endeudamiento', numeric: true },
];

const usdMillones = monto => `USD ${(monto / 1e6).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} M`;
const aNumero = texto => Number(String(texto).replace(/\./g, ''));
const MAX_ENDEUDAMIENTO = Math.max(...MUNICIPIOS.map(m => m.endeudamiento));

/** Lista de montos con una barra proporcional al mayor de la lista. */
function ListaMontos({ titulo, items }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontWeight: 600, marginBottom: 6 }}>{titulo}</div>
      {!items ? (
        <span style={{ color: TINTA.secundaria }}>Sin registros para este municipio en la base.</span>
      ) : (
        <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6 }}>
          {items.map((item, i) => {
            const max = Math.max(...items.map(x => x.monto));
            return (
              <li key={item.nombre + i}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={item.nombre}>{item.nombre}</span>
                  <span style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: TINTA.secundaria }}>{usdMillones(item.monto)}</span>
                </div>
                <div aria-hidden="true" style={{ height: 4, background: '#ececec', borderRadius: 2, marginTop: 3 }}>
                  <div style={{ width: `${(100 * item.monto) / max}%`, height: '100%', background: '#9a9a9a', borderRadius: 2 }} />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function DetalleMunicipio({ detalle, nombre }) {
  return (
    <tr>
      <td colSpan={5} style={{ background: '#f8f8fa', padding: '14px 18px 16px 48px', color: TINTA.primaria, fontSize: 13, borderBottom: '1px solid #ededed' }}>
        <div role="region" aria-label={`Detalle de ${nombre}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px 28px' }}>
          <ListaMontos titulo="Top financiadores" items={detalle.financiadores} />
          <ListaMontos titulo="Top sectores" items={detalle.sectores} />
        </div>
        <div style={{ marginTop: 12 }}>
          <span style={{ color: TINTA.secundaria }}>Ticket promedio: </span>
          <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{detalle.ticket ? usdMillones(detalle.ticket) : 'No disponible'}</strong>
        </div>
      </td>
    </tr>
  );
}

/** Tabla de municipios: filtro por región, orden por columna y filas desplegables. */
function MejoresMunicipiosTable({ width, height }) {
  const [region, setRegion] = useState('Todas');
  const [sort, setSort] = useState({ key: 'endeudamiento', dir: 'asc' });
  const [abiertos, setAbiertos] = useState(() => new Set());

  const filas = useMemo(() => {
    const factor = sort.dir === 'asc' ? 1 : -1;
    return MUNICIPIOS
      .map(m => ({ ...m, habitantes: aNumero(m.poblacion) }))
      .filter(m => region === 'Todas' || m.region === region)
      .sort((a, b) => {
        const va = a[sort.key];
        const vb = b[sort.key];
        return (typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb), 'es')) * factor;
      });
  }, [region, sort]);

  const toggle = nombre => setAbiertos(prev => {
    const next = new Set(prev);
    if (next.has(nombre)) next.delete(nombre);
    else next.add(nombre);
    return next;
  });
  const ordenarPor = col => setSort(prev => (prev.key === col.key
    ? { key: col.key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
    : { key: col.key, dir: col.numeric ? 'desc' : 'asc' }));

  return (
    <div style={{ width, height, background: '#fff', borderRadius: 10, boxShadow: '0 1px 6px rgba(0,0,0,0.06)', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={{ padding: '14px 16px 10px', borderBottom: '1px solid #ededed' }}>
        <div style={{ fontWeight: 600, color: TINTA.primaria, fontSize: 15 }}>
          Mejores calificaciones por criterios invariables y CAPAG &quot;A&quot;
        </div>
        <div role="group" aria-label="Filtrar por región" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          {REGIONES.map(r => (
            <button key={r} type="button" className="chip" aria-pressed={region === r} onClick={() => setRegion(r)}>
              {r}
            </button>
          ))}
        </div>
      </div>
      <div className="tabla-datos" style={{ flex: 1, minHeight: 0, borderRadius: 0, boxShadow: 'none' }}>
        <table>
          <caption className="visualmente-oculto">Municipios con mejores calificaciones; {filas.length} resultados</caption>
          <thead>
            <tr>
              <th scope="col" style={{ width: 36 }}><span className="visualmente-oculto">Detalles</span></th>
              {COLUMNAS.map(col => {
                const activo = sort.key === col.key;
                return (
                  <th key={col.key} scope="col" aria-sort={activo ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} style={{ textAlign: col.numeric ? 'right' : 'left' }}>
                    <button type="button" onClick={() => ordenarPor(col)}>
                      {col.label}
                      <span aria-hidden="true" style={{ color: activo ? TINTA.primaria : '#c2c2c2', marginLeft: 4 }}>
                        {activo ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filas.map(m => {
              const abierto = abiertos.has(m.nombre);
              return (
                <Fragment key={m.nombre}>
                  <tr style={{ background: abierto ? '#f3f3f7' : undefined }}>
                    <td style={{ textAlign: 'center', padding: '6px 4px' }}>
                      <button
                        type="button"
                        onClick={() => toggle(m.nombre)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, borderRadius: 6, display: 'inline-flex' }}
                        aria-expanded={abierto}
                        aria-label={abierto ? `Cerrar detalles de ${m.nombre}` : `Ver detalles de ${m.nombre}`}
                      >
                        {abierto ? <FaChevronDown color={ROJO} size={14} /> : <FaChevronRight color={ROJO} size={14} />}
                      </button>
                    </td>
                    <th scope="row" style={{ position: 'static', background: 'transparent', textAlign: 'left', fontWeight: 500, padding: '7px 12px', borderBottom: '1px solid #ededed' }}>{m.nombre}</th>
                    <td className="num">{m.poblacion}</td>
                    <td>{m.region}</td>
                    <td className="num" style={{ minWidth: 140 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
                        <div aria-hidden="true" style={{ flex: '0 1 80px', height: 6, background: '#efefef', borderRadius: 3 }}>
                          <div style={{ width: `${(100 * m.endeudamiento) / MAX_ENDEUDAMIENTO}%`, height: '100%', background: ROJO, borderRadius: 3 }} />
                        </div>
                        <span style={{ minWidth: '3em', fontWeight: 600 }}>{m.endeudamiento.toLocaleString('es-ES')}</span>
                      </div>
                    </td>
                  </tr>
                  {abierto && <DetalleMunicipio detalle={DETALLES[m.nombre]} nombre={m.nombre} />}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function OportunidadesPage({ onBack }) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <SlidePage onBack={onBack}>
      <InfoCard title="Oportunidades">
        <div style={{ color: '#222', fontSize: '1em', width: '100%' }}>
          <span style={{ display: 'block', marginTop: 'clamp(1.5em, 9vh, 5em)', marginBottom: 'clamp(1.5em, 9vh, 5em)' }}>
            Para <b style={{ color: ROJO }}>FONPLATA</b>, las oportunidades más afines se encuentran en municipios con tickets promedio entre 10 y 50 millones de dólares y sectores como desarrollo urbano, transporte y agua. <b>Marabá</b> resalta como el caso más atractivo por monto y sector. Otros municipios como <b>Valinhos</b>, <b>Vilhena</b> y <b>Ponta Grossa</b> también presentan potencial, aunque sus tickets individuales son algo menores.
          </span>
          <span style={{ display: 'block', marginTop: 'clamp(1.5em, 9vh, 5em)', marginBottom: 'clamp(1.5em, 9vh, 5em)', color: '#888', fontSize: '0.91em' }}>
            Cabe aclarar que este análisis no constituye una sugerencia de inversión, sino una descripción de los municipios que presentan mayor afinidad con el perfil operativo y el rol que juega FONPLATA en el mercado regional de financiamiento al desarrollo.
          </span>
        </div>
      </InfoCard>

      <ChartColumn>
        <ChartArea minHeight={400} mobileHeight={560}>
          {({ width, height }) => <MejoresMunicipiosTable width={Math.min(width, 860)} height={Math.min(height, 720)} />}
        </ChartArea>
      </ChartColumn>
    </SlidePage>
  );
}
