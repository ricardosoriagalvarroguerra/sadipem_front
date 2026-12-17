import { useDeferredValue, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import BarrasAcreedores from '../components/charts/BarrasAcreedores';
import ColumnasAnio from '../components/charts/ColumnasAnio';
import TopBar from '../components/layout/TopBar';
import DataStatus from '../components/ui/DataStatus';
import Leyenda from '../components/ui/Leyenda';
import StatTile from '../components/ui/StatTile';
import TablaOperaciones from '../components/ui/TablaOperaciones';
import { cargarDescripciones, useDatosExplorar, useDescripciones } from '../hooks/useApi';
import useElementSize from '../hooks/useElementSize';
import useWindowSize from '../hooks/useWindowSize';
import { FONDO, TOPBAR_HEIGHT } from '../lib/config';
import { aCSV, CLAVES_FILTRO, filtrar, montoPorAnio, opcionesFiltros, prepararOperaciones, resumen, topAcreedores } from '../lib/explorar';
import { COLOR_CLASIFICACION, TINTA } from '../lib/tema';

const LEYENDA_ANIOS = [
  { key: 'Externo', label: 'Externo', color: COLOR_CLASIFICACION.Externo, forma: 'rect' },
  { key: 'Interno', label: 'Interno', color: COLOR_CLASIFICACION.Interno, forma: 'rect' },
];

const tarjeta = { background: '#fff', borderRadius: 12, boxShadow: '0 1px 6px rgba(0,0,0,0.06)', minWidth: 0 };

function Campo({ label, children }) {
  return (
    <label className="campo">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Select({ value, onChange, opciones, todos = 'Todos', formato = v => v }) {
  return (
    <select className="campo-control" value={value} onChange={e => onChange(e.target.value)}>
      <option value="">{todos}</option>
      {opciones.map(o => <option key={o} value={o}>{formato(o)}</option>)}
    </select>
  );
}

/** Tarjeta de gráfico que mide su ancho para dibujar el SVG a la medida. */
function TarjetaGrafico({ titulo, subtitulo, extra, children }) {
  const [ref, { width }] = useElementSize();
  return (
    <section style={{ ...tarjeta, padding: '16px 18px' }} aria-label={titulo}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
        <div>
          <h2 style={{ fontSize: '1rem', margin: 0, color: TINTA.primaria, fontWeight: 600 }}>{titulo}</h2>
          {subtitulo && <p style={{ margin: '2px 0 0', fontSize: 12, color: TINTA.secundaria }}>{subtitulo}</p>}
        </div>
        {extra}
      </div>
      <div ref={ref} style={{ width: '100%' }}>{width > 0 && children(width)}</div>
    </section>
  );
}

/**
 * Estructura de la página mientras llegan los datos: el usuario ve dónde va a
 * aparecer cada cosa en vez de una pantalla vacía.
 */
function EsqueletoExplorador() {
  const bloque = (h, extra) => <div className="esqueleto" style={{ height: h, ...extra }} />;
  return (
    <div role="status" aria-label="Cargando operaciones" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        {[0, 1, 2, 3, 4].map(i => <div key={i} style={{ flex: '1 1 220px', maxWidth: 380 }}>{bloque(76, { borderRadius: 10 })}</div>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 480px), 1fr))', gap: 18 }}>
        {bloque(330, { borderRadius: 12 })}
        {bloque(330, { borderRadius: 12 })}
      </div>
      <div style={{ ...tarjeta, padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[0, 1, 2, 3, 4, 5].map(i => <div key={i}>{bloque(18, { borderRadius: 4, width: `${92 - i * 5}%` })}</div>)}
      </div>
      <span className="visualmente-oculto">Cargando operaciones…</span>
    </div>
  );
}

function descargar(nombre, contenido) {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Explorador de operaciones SADIPEM dentro de la app (antes era una app de
 * Streamlit aparte). Los filtros viven en la URL, así que un enlace guarda la
 * vista filtrada. Los dos gráficos filtran al hacer clic.
 */
export default function ExplorarPage() {
  const { data, loading, error } = useDatosExplorar();
  const [params, setParams] = useSearchParams();
  const [pagina, setPagina] = useState(1);
  const { isMobile } = useWindowSize();

  const filtros = useMemo(() => Object.fromEntries(CLAVES_FILTRO.map(k => [k, params.get(k) || ''])), [params]);
  const filtrosDiferidos = useDeferredValue(filtros);
  const activos = CLAVES_FILTRO.filter(k => filtros[k]).length;
  const hayFiltros = activos > 0;
  const camposEstilo = { display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${isMobile ? 140 : 170}px, 1fr))`, gap: '10px 14px', padding: isMobile ? '4px 14px 14px' : 0 };

  function setFiltros(cambios) {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(cambios)) {
      if (v === '' || v == null) next.delete(k);
      else next.set(k, String(v));
    }
    setParams(next, { replace: true });
    setPagina(1);
  }
  const setFiltro = k => v => setFiltros({ [k]: v });

  // Las descripciones se piden solo al buscar, abrir un detalle o descargar.
  const [pedirDescripciones, setPedirDescripciones] = useState(false);
  const descripciones = useDescripciones(pedirDescripciones || Boolean(filtros.q));
  const operaciones = useMemo(() => prepararOperaciones(data, descripciones.data), [data, descripciones.data]);
  const opciones = useMemo(() => opcionesFiltros(operaciones), [operaciones]);
  const filtradas = useMemo(() => filtrar(operaciones, filtrosDiferidos), [operaciones, filtrosDiferidos]);
  // Cada gráfico ignora su propio filtro, para que se vea lo elegido en su contexto.
  const porAnio = useMemo(
    () => montoPorAnio(filtrar(operaciones, { ...filtrosDiferidos, desde: '', hasta: '' }), opciones.years),
    [operaciones, filtrosDiferidos, opciones.years],
  );
  const acreedores = useMemo(() => topAcreedores(filtrar(operaciones, { ...filtrosDiferidos, acreedor: '' }), 10), [operaciones, filtrosDiferidos]);
  const r = useMemo(() => resumen(filtradas), [filtradas]);

  const periodo = opciones.years.length ? `${opciones.years[0]}–${opciones.years[opciones.years.length - 1]}` : '';
  const anioUnico = filtros.desde && filtros.desde === filtros.hasta ? Number(filtros.desde) : null;
  const elegirAnio = year => (anioUnico === year ? setFiltros({ desde: '', hasta: '' }) : setFiltros({ desde: year, hasta: year }));
  const elegirAcreedor = nombre => setFiltro('acreedor')(filtros.acreedor === nombre ? '' : nombre);
  const hoy = new Date().toISOString().slice(0, 10).replace(/-/g, '');

  const campos = (
    <>
      <Campo label="Buscar">
        <input
          className="campo-control"
          type="search"
          placeholder="Ente, acreedor, sector…"
          value={filtros.q}
          onChange={e => setFiltro('q')(e.target.value)}
        />
      </Campo>
      <Campo label="Desde">
        <Select value={filtros.desde} onChange={setFiltro('desde')} opciones={opciones.years} todos="Inicio" />
      </Campo>
      <Campo label="Hasta">
        <Select value={filtros.hasta} onChange={setFiltro('hasta')} opciones={opciones.years} todos="Fin" />
      </Campo>
      {opciones.regiones.length > 0 && (
        <Campo label="Región"><Select value={filtros.region} onChange={setFiltro('region')} opciones={opciones.regiones} todos="Todas" /></Campo>
      )}
      {opciones.ufs.length > 0 && (
        <Campo label="UF"><Select value={filtros.uf} onChange={setFiltro('uf')} opciones={opciones.ufs} todos="Todas" /></Campo>
      )}
      <Campo label="Tipo de ente">
        <Select value={filtros.tipo} onChange={setFiltro('tipo')} opciones={opciones.tiposEnte} formato={v => (v === 'Município' ? 'Municipio' : v)} />
      </Campo>
      <Campo label="Clasificación">
        <Select value={filtros.clas} onChange={setFiltro('clas')} opciones={opciones.clasificaciones} todos="Todas" />
      </Campo>
      <Campo label="Acreedor">
        <Select value={filtros.acreedor} onChange={setFiltro('acreedor')} opciones={opciones.acreedores} />
      </Campo>
      {opciones.sectores.length > 0 && (
        <Campo label="Sector"><Select value={filtros.sector} onChange={setFiltro('sector')} opciones={opciones.sectores} /></Campo>
      )}
      <Campo label="Garantía soberana">
        <Select value={filtros.garantia} onChange={setFiltro('garantia')} opciones={opciones.garantias} todos="Todas" formato={v => (v === 'Si' ? 'Sí' : v)} />
      </Campo>
    </>
  );

  return (
    <div style={{ background: FONDO, minHeight: '100vh', paddingTop: TOPBAR_HEIGHT, boxSizing: 'border-box' }}>
      <TopBar />
      <main style={{ maxWidth: 1600, margin: '0 auto', padding: 'clamp(16px, 3vh, 32px) clamp(16px, 3vw, 40px) 48px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(1.6rem, 2.4vw, 2.1rem)', margin: 0, color: '#c1121f', lineHeight: 1.15 }}>Explorar datos</h1>
            <p style={{ margin: '6px 0 0', color: TINTA.secundaria }}>
              Operaciones de crédito de estados y municipios registradas en SADIPEM{periodo ? ` · ${periodo}` : ''}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {hayFiltros && <button type="button" className="boton-secundario" onClick={() => setFiltros(Object.fromEntries(CLAVES_FILTRO.map(k => [k, ''])))}>Limpiar filtros</button>}
            <button
              type="button"
              className="boton-primario"
              disabled={!filtradas.length}
              onClick={async () => {
                const desc = descripciones.data ?? await cargarDescripciones();
                const conDescripcion = desc ? filtradas.map(o => (o.descripcion ? o : { ...o, descripcion: desc[o.id] ?? null })) : filtradas;
                descargar(`sadipem-operaciones-${hoy}.csv`, aCSV(conDescripcion));
              }}
              title="CSV separado por punto y coma, con coma decimal (Excel en español)"
            >
              Descargar CSV ({filtradas.length.toLocaleString('es-ES')})
            </button>
          </div>
        </header>

        {/* En móvil los filtros van plegados para no tapar los datos. */}
        <section aria-label="Filtros" style={{ ...tarjeta, padding: isMobile ? 0 : '14px 16px' }}>
          {isMobile ? (
            <details className="filtros-plegables">
              <summary>Filtros{activos ? ` (${activos} ${activos === 1 ? 'activo' : 'activos'})` : ''}</summary>
              <div style={camposEstilo}>
                {campos}
              </div>
            </details>
          ) : (
            <div style={camposEstilo}>
              {campos}
            </div>
          )}
        </section>

        {loading && !error ? <EsqueletoExplorador /> : (
        <DataStatus loading={false} error={error}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
            <StatTile label="Operaciones" valor={r.n} unidad={r.n === operaciones.length ? 'en total' : `de ${operaciones.length.toLocaleString('es-ES')}`} />
            <StatTile label="Monto aprobado" valor={r.total / 1e6} unidad="M USD" acento />
            <StatTile label="Monto mediano por operación" valor={r.mediana != null ? r.mediana / 1e6 : null} unidad="M USD" />
            <StatTile label="Plazo promedio" valor={r.plazoMedio} unidad="años" />
            <StatTile label="Externo" valor={r.pctExterno} unidad="% del monto" />
          </div>

          {filtradas.length === 0 ? (
            <div role="status" style={{ ...tarjeta, padding: 32, textAlign: 'center', color: TINTA.secundaria }}>
              Ninguna operación cumple estos filtros.{' '}
              <button type="button" className="boton-secundario" onClick={() => setFiltros(Object.fromEntries(CLAVES_FILTRO.map(k => [k, ''])))}>Limpiar filtros</button>
            </div>
          ) : (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 480px), 1fr))', gap: 18 }}>
                <TarjetaGrafico
                  titulo="Monto aprobado por año"
                  subtitulo={anioUnico ? `Filtrando ${anioUnico} · clic de nuevo para quitar` : 'Clic en un año para filtrar'}
                  extra={<Leyenda items={LEYENDA_ANIOS} label="Colores: externo e interno" />}
                >
                  {width => <ColumnasAnio data={porAnio} width={width} height={260} seleccionado={anioUnico} onSelect={elegirAnio} />}
                </TarjetaGrafico>
                <TarjetaGrafico
                  titulo="Principales acreedores"
                  subtitulo={filtros.acreedor ? 'Filtrando un acreedor · clic de nuevo para quitar' : 'Top 10 por monto · clic para filtrar'}
                >
                  {width => <BarrasAcreedores data={acreedores} width={width} seleccionado={filtros.acreedor} onSelect={elegirAcreedor} />}
                </TarjetaGrafico>
              </div>

              <section style={tarjeta} aria-label="Operaciones">
                <TablaOperaciones
                  operaciones={filtradas}
                  pagina={pagina}
                  onPagina={setPagina}
                  onDetalle={() => setPedirDescripciones(true)}
                  cargandoDescripciones={descripciones.loading}
                />
              </section>
            </>
          )}
        </DataStatus>
        )}
      </main>
    </div>
  );
}
