import { Fragment, useMemo, useState } from 'react';
import { FaChevronDown, FaChevronRight } from 'react-icons/fa';
import { fmtAnios, fmtNum, fmtUsdM, ROJO, TINTA } from '../../lib/tema';

const COLUMNAS = [
  { key: 'fecha', label: 'Fecha' },
  { key: 'ente', label: 'Ente' },
  { key: 'tipoEnte', label: 'Tipo' },
  { key: 'acreedorCorto', label: 'Acreedor' },
  { key: 'clasificacion', label: 'Clasificación' },
  { key: 'sector', label: 'Sector' },
  { key: 'usd', label: 'Monto', numeric: true },
  { key: 'plazo', label: 'Plazo', numeric: true },
  { key: 'garantia', label: 'Garantía', },
];

const TAMANOS = [25, 50, 100];
const fmtFecha = f => (f ? f.split('-').reverse().join('/') : '—');

function Detalle({ op, columnas, cargandoDescripcion }) {
  const campos = [
    ['Acreedor', op.acreedor],
    ['Tipo de acreedor', op.tipoAcreedor],
    ['Región', op.region],
    ['UF', op.uf],
    ['Tipo de deuda', op.tipoDeuda],
    ['Valor original', op.valor != null ? `${op.valor}${op.divisa ? ` ${op.divisa}` : ''}` : null],
    ['Estado', op.estado],
    ['Fecha de finalización', op.fechaFin ? fmtFecha(String(op.fechaFin).slice(0, 10)) : null],
    ['ID', op.id],
  ].filter(([, v]) => v != null && v !== '');
  return (
    <tr>
      <td colSpan={columnas + 1} style={{ background: '#f8f8fa', padding: '12px 16px 14px 44px', borderBottom: '1px solid #ededed' }}>
        <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '8px 24px', margin: 0, fontSize: 13 }}>
          {campos.map(([k, v]) => (
            <div key={k}>
              <dt style={{ color: TINTA.secundaria, fontSize: 12 }}>{k}</dt>
              <dd style={{ margin: 0, color: TINTA.primaria }}>{v}</dd>
            </div>
          ))}
        </dl>
        {op.descripcion ? (
          <p style={{ margin: '10px 0 0', fontSize: 13, color: TINTA.primaria, maxWidth: 900 }}>
            <span style={{ color: TINTA.secundaria }}>Descripción: </span>{op.descripcion}
          </p>
        ) : cargandoDescripcion && (
          <p role="status" style={{ margin: '10px 0 0', fontSize: 13, color: TINTA.secundaria }}>Cargando descripción…</p>
        )}
      </td>
    </tr>
  );
}

// Celdas de una sola línea (el texto completo queda en el title): así todas
// las filas tienen la misma altura.
const celdaCorta = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

// Un solo comparador: localeCompare(…, 'es') crea uno nuevo en cada comparación
// y ordenar miles de filas se nota.
const compararEs = new Intl.Collator('es').compare;

/** Tabla de operaciones: orden por columna, paginación y detalle desplegable. */
export default function TablaOperaciones({ operaciones, pagina, onPagina, onDetalle, cargandoDescripciones = false }) {
  const [sort, setSort] = useState({ key: 'fecha', dir: 'desc' });
  const [tamano, setTamano] = useState(25);
  const [abiertas, setAbiertas] = useState(() => new Set());

  const ordenadas = useMemo(() => {
    const factor = sort.dir === 'asc' ? 1 : -1;
    return [...operaciones].sort((a, b) => {
      const va = a[sort.key];
      const vb = b[sort.key];
      if (va == null) return 1;
      if (vb == null) return -1;
      return (typeof va === 'number' ? va - vb : compararEs(String(va), String(vb))) * factor;
    });
  }, [operaciones, sort]);

  const paginas = Math.max(1, Math.ceil(ordenadas.length / tamano));
  const actual = Math.min(pagina, paginas);
  const visibles = ordenadas.slice((actual - 1) * tamano, actual * tamano);
  const desde = ordenadas.length ? (actual - 1) * tamano + 1 : 0;
  const hasta = Math.min(actual * tamano, ordenadas.length);

  const ordenarPor = col => {
    setSort(prev => (prev.key === col.key
      ? { key: col.key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
      : { key: col.key, dir: col.numeric || col.key === 'fecha' ? 'desc' : 'asc' }));
    onPagina(1);
  };
  const toggle = id => {
    if (!abiertas.has(id)) onDetalle?.();
    setAbiertas(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div>
      <div className="tabla-datos" style={{ borderRadius: 0, boxShadow: 'none', maxHeight: 'none' }}>
        <table>
          <caption className="visualmente-oculto">Operaciones filtradas, página {actual} de {paginas}</caption>
          <thead>
            <tr>
              <th scope="col" style={{ width: 32 }}><span className="visualmente-oculto">Detalle</span></th>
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
            {visibles.map(op => {
              const abierta = abiertas.has(op.id);
              return (
                <Fragment key={op.id}>
                  <tr style={{ background: abierta ? '#f3f3f7' : undefined }}>
                    <td style={{ padding: '4px 2px 4px 8px' }}>
                      <button
                        type="button"
                        onClick={() => toggle(op.id)}
                        aria-expanded={abierta}
                        aria-label={`${abierta ? 'Ocultar' : 'Ver'} detalle de ${op.ente}, ${op.acreedorCorto}, ${fmtFecha(op.fecha)}`}
                        style={{ background: 'none', border: 'none', padding: 4, borderRadius: 6, cursor: 'pointer', display: 'inline-flex' }}
                      >
                        {abierta ? <FaChevronDown color={ROJO} size={12} /> : <FaChevronRight color={ROJO} size={12} />}
                      </button>
                    </td>
                    <td className="num" style={{ textAlign: 'left' }}>{fmtFecha(op.fecha)}</td>
                    <td style={{ ...celdaCorta, maxWidth: 260 }} title={op.uf ? `${op.ente} · ${op.uf}` : op.ente}>{op.ente}{op.uf ? <span style={{ color: TINTA.secundaria }}> · {op.uf}</span> : null}</td>
                    <td>{op.tipoEnte === 'Município' ? 'Municipio' : op.tipoEnte || '—'}</td>
                    <td style={{ ...celdaCorta, maxWidth: 220 }} title={op.acreedor}>{op.acreedorCorto}</td>
                    <td>{op.clasificacion || '—'}</td>
                    <td style={{ ...celdaCorta, maxWidth: 220 }} title={op.sector || ''}>{op.sector || '—'}</td>
                    <td className="num">{op.usd > 0 && op.usd < 5000 ? '< 0,01 M USD' : fmtUsdM(op.usd, 2)}</td>
                    <td className="num">{op.plazo != null ? fmtAnios(op.plazo) : '—'}</td>
                    <td>{op.garantia === 'Si' ? 'Sí' : op.garantia || '—'}</td>
                  </tr>
                  {abierta && <Detalle op={op} columnas={COLUMNAS.length} cargandoDescripcion={cargandoDescripciones} />}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', padding: '10px 14px', borderTop: '1px solid #ededed', fontSize: 13, color: TINTA.secundaria }}>
        <span aria-live="polite">
          {ordenadas.length ? `${fmtNum(desde)}–${fmtNum(hasta)} de ${fmtNum(ordenadas.length)} operaciones` : 'Sin operaciones'}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            Filas por página
            <select className="campo-control" value={tamano} onChange={e => { setTamano(Number(e.target.value)); onPagina(1); }} style={{ width: 'auto' }}>
              {TAMANOS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <button type="button" className="chip" onClick={() => onPagina(actual - 1)} disabled={actual <= 1} aria-label="Página anterior">‹ Anterior</button>
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>{actual} / {paginas}</span>
          <button type="button" className="chip" onClick={() => onPagina(actual + 1)} disabled={actual >= paginas} aria-label="Página siguiente">Siguiente ›</button>
        </div>
      </div>
    </div>
  );
}
