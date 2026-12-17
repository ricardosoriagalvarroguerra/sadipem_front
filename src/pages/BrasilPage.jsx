import * as d3 from 'd3';
import { useMemo, useState } from 'react';
import StackedBarChart from '../components/charts/StackedBarChart';
import SlidePage, { ChartColumn, ChartPanel, InfoCard } from '../components/layout/SlidePage';
import DataStatus from '../components/ui/DataStatus';
import Leyenda from '../components/ui/Leyenda';
import StatTile from '../components/ui/StatTile';
import { useDatos } from '../hooks/useApi';
import useWindowSize from '../hooks/useWindowSize';
import { apilarPorAnio } from '../lib/agregados';
import { getYear } from '../lib/format';
import { COLOR_CLASIFICACION, fmtPct, fmtUsdM, ROJO, TINTA } from '../lib/tema';

const PLAZOS = [
  { label: 'Menor a 5 años', min: 0, max: 4 },
  { label: '5 a 8 años', min: 5, max: 8 },
  { label: '9 a 13 años', min: 9, max: 13 },
  { label: '15 a 20 años', min: 15, max: 20 },
  { label: 'Mayor a 20 años', min: 21, max: 1000 },
];

const sumaUsd = filas => filas.reduce((sum, d) => sum + (d.valor_usd || 0), 0);

/**
 * Promedios anuales de los últimos 5 años con datos y % de deuda externa por plazo.
 * La ventana de 5 años termina en el último año presente en los datos: antes
 * terminaba en el año en curso, y como el backend devuelve hasta 2024, en 2026
 * se dividía entre 5 lo aprobado en solo 3 años.
 */
function calcularMetricas(datosMunicipio) {
  const ultimoAnio = d3.max(datosMunicipio, d => getYear(d.fecha_contratacion));
  if (ultimoAnio == null) return { ultimoAnio: null, promAprobUlt5: null, promFonplata: null, tablaPlazos: [] };

  const ult5 = datosMunicipio.filter(d => {
    const year = getYear(d.fecha_contratacion);
    return year >= ultimoAnio - 4 && year <= ultimoAnio;
  });
  const promAprobUlt5 = sumaUsd(ult5.filter(d => d.RGF_clasificacion === 'Externo')) / 5 / 1e6;
  const promFonplata = sumaUsd(ult5.filter(d => d.nombre_acreedor?.toUpperCase().includes('FONPLATA'))) / 5 / 1e6;

  const conGarantia = datosMunicipio.filter(d => {
    const year = getYear(d.fecha_contratacion);
    return (
      d.garantia_soberana === 'Si' &&
      d.tiempo_prestamo != null &&
      year >= 2020 && year <= 2024 &&
      (d.RGF_clasificacion === 'Externo' || d.RGF_clasificacion === 'Interno')
    );
  });
  const tablaPlazos = PLAZOS.map(rango => {
    const enRango = conGarantia.filter(d => d.tiempo_prestamo >= rango.min && d.tiempo_prestamo <= rango.max);
    const externos = enRango.filter(d => d.RGF_clasificacion === 'Externo').length;
    return {
      plazo: rango.label,
      n: enRango.length,
      pct: enRango.length > 0 ? (100 * externos) / enRango.length : 0,
    };
  });

  return { ultimoAnio, promAprobUlt5, promFonplata, tablaPlazos };
}

/**
 * Cifras del primer párrafo, calculadas con los mismos datos que el gráfico
 * "Plazo > 0 años". Antes el texto hablaba de 2010–2024 y de un repunte
 * externo en 2024, pero el gráfico muestra 2018–2024 (el back filtra esos
 * años) y en los datos reales el peso externo de 2024 es el más bajo del
 * período (validado con producción el 17/12/2026).
 */
function resumenExterno(filas) {
  const conMonto = filas.filter(f => f.total > 0);
  if (!conMonto.length) return null;
  const pctDe = f => (100 * f.usd.Externo) / f.total;
  const total = conMonto.reduce((s, f) => s + f.total, 0);
  const externo = conMonto.reduce((s, f) => s + f.usd.Externo, 0);
  const max = conMonto.reduce((a, f) => (pctDe(f) > pctDe(a) ? f : a));
  const min = conMonto.reduce((a, f) => (pctDe(f) < pctDe(a) ? f : a));
  const ultimo = conMonto[conMonto.length - 1];
  return {
    desde: conMonto[0].year,
    hasta: ultimo.year,
    pct: (100 * externo) / total,
    anioMax: max.year,
    pctMax: pctDe(max),
    pctUltimo: pctDe(ultimo),
    ultimoEsMinimo: min.year === ultimo.year,
  };
}

/** Tabla de plazos con una barra fina que muestra el % de deuda externa. */
function TablaPlazos({ filas }) {
  const celda = { borderBottom: '1px solid #ededed', padding: '0.4em 0.5em', color: TINTA.primaria };
  return (
    <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.88em' }}>
      <caption style={{ textAlign: 'left', color: TINTA.secundaria, fontSize: '0.9em', paddingBottom: 4 }}>
        Préstamos con garantía soberana, 2020–2024
      </caption>
      <thead>
        <tr>
          <th scope="col" style={{ ...celda, textAlign: 'left', borderBottom: '1px solid #c2c2c2', fontWeight: 600 }}>Plazo</th>
          <th scope="col" style={{ ...celda, textAlign: 'left', borderBottom: '1px solid #c2c2c2', fontWeight: 600 }}>% Externa</th>
        </tr>
      </thead>
      <tbody>
        {filas.map(row => (
          <tr key={row.plazo} title={`${row.n} operaciones`}>
            <td style={celda}>{row.plazo}</td>
            <td style={{ ...celda, width: '55%' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div aria-hidden="true" style={{ flex: 1, height: 6, background: '#efefef', borderRadius: 3 }}>
                  <div style={{ width: `${row.pct}%`, height: '100%', background: ROJO, borderRadius: 3 }} />
                </div>
                <span style={{ minWidth: '3.4em', textAlign: 'right', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>{fmtPct(row.pct)}</span>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Etiqueta vertical; con writing-mode ocupa solo su ancho real (rotada con
// transform reservaba ~130 px de ancho y le quitaba lugar al gráfico).
const pillStyle = {
  border: `1.5px solid ${ROJO}`,
  borderRadius: 20,
  color: ROJO,
  fontSize: '0.9rem',
  fontWeight: 500,
  letterSpacing: '0.01em',
  padding: '1.1em 0.2em',
  minHeight: 110,
  boxSizing: 'border-box',
  textAlign: 'center',
  whiteSpace: 'nowrap',
  writingMode: 'vertical-rl',
};

// Ancho de la etiqueta vertical más el espacio que la separa del gráfico.
const ANCHO_ETIQUETA = 50;

const LEYENDA = [
  { key: 'Externo', label: 'Externo', color: COLOR_CLASIFICACION.Externo, forma: 'rect' },
  { key: 'Interno', label: 'Interno', color: COLOR_CLASIFICACION.Interno, forma: 'rect' },
];

export default function BrasilPage({ onBack, onNext }) {
  const { data: datos, loading, error } = useDatos();
  const { isMobile } = useWindowSize();
  const [anioResaltado, setAnioResaltado] = useState(null);

  const datosMunicipio = useMemo(() => datos.filter(d => d.tipo_ente === 'Município'), [datos]);
  const datosGraf1 = useMemo(() => datosMunicipio.filter(d => getYear(d.fecha_contratacion) !== 2009), [datosMunicipio]);
  const datosGraf2 = useMemo(() => datosMunicipio.filter(d => d.tiempo_prestamo > 13), [datosMunicipio]);
  const { ultimoAnio, promAprobUlt5, promFonplata, tablaPlazos } = useMemo(() => calcularMetricas(datosMunicipio), [datosMunicipio]);
  const textoExterno = useMemo(() => resumenExterno(apilarPorAnio(datosGraf1)), [datosGraf1]);
  const periodo = ultimoAnio ? `Municipios, ${ultimoAnio - 4}–${ultimoAnio}` : 'Municipios';

  // Vista de tabla: los dos gráficos en una sola tabla por año.
  const tabla = useMemo(() => {
    const todos = new Map(apilarPorAnio(datosGraf1).map(f => [f.year, f]));
    const largos = new Map(apilarPorAnio(datosGraf2).map(f => [f.year, f]));
    const rows = [...todos.keys()].map(year => ({
      id: year,
      year,
      pctTodos: 100 * todos.get(year).Externo,
      usdTodos: todos.get(year).total,
      pctLargos: largos.has(year) ? 100 * largos.get(year).Externo : null,
      usdLargos: largos.get(year)?.total ?? null,
    }));
    const pct = v => (v == null ? '—' : fmtPct(v));
    const usd = v => (v == null ? '—' : fmtUsdM(v));
    return {
      caption: 'Deuda municipal: % externo del monto aprobado por año',
      initialSort: { key: 'year', dir: 'asc' },
      rows,
      columns: [
        { key: 'year', label: 'Año', numeric: true },
        { key: 'pctTodos', label: 'Externo (todos los plazos)', numeric: true, format: pct },
        { key: 'usdTodos', label: 'Monto total', numeric: true, format: usd },
        { key: 'pctLargos', label: 'Externo (plazo > 13 años)', numeric: true, format: pct },
        { key: 'usdLargos', label: 'Monto total (> 13 años)', numeric: true, format: usd },
      ],
    };
  }, [datosGraf1, datosGraf2]);

  return (
    <SlidePage onBack={onBack} onNext={onNext}>
      <InfoCard title="Externo Vs Interno">
        <div style={{ color: '#222', fontSize: '1.13em', width: '100%' }}>
          {textoExterno ? (
            <>
              Entre {textoExterno.desde} y {textoExterno.hasta} la mayor parte de la deuda municipal fue{' '}
              <span style={{ color: '#666', fontWeight: 'bold' }}>{textoExterno.pct < 50 ? 'interna' : 'externa'}</span>: el recurso{' '}
              <span style={{ color: ROJO, fontWeight: 'bold' }}>externo</span> representó el {fmtPct(textoExterno.pct, 0)} del monto aprobado.
              {textoExterno.anioMax !== textoExterno.hasta ? (
                <> Su mayor peso fue en {textoExterno.anioMax} ({fmtPct(textoExterno.pctMax, 0)}) y en {textoExterno.hasta} {textoExterno.ultimoEsMinimo ? 'cae a su nivel más bajo del período' : 'se ubica en'} ({fmtPct(textoExterno.pctUltimo, 0)}).</>
              ) : (
                <> Su mayor peso fue en {textoExterno.hasta} ({fmtPct(textoExterno.pctMax, 0)}).</>
              )}
            </>
          ) : (
            <>
              La mayor parte de la deuda municipal es <span style={{ color: '#666', fontWeight: 'bold' }}>interna</span>; el recurso <span style={{ color: ROJO, fontWeight: 'bold' }}>externo</span> tiene un peso menor que varía año a año.
            </>
          )}
          <br /><br />
          <div style={{ margin: '0.7em 0', width: '100%' }}>
            <TablaPlazos filas={tablaPlazos} />
          </div>
          <span style={{ display: 'block', marginTop: '1.2em' }}>
            En plazos más largos, el patrón se <b>invierte</b>: tres de cada cuatro reales provienen del exterior, en donde se encuentran nuestros pares multilaterales.
          </span>
        </div>
      </InfoCard>

      <ChartColumn>
        <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: isMobile ? 12 : 20, marginBottom: 8 }}>
          <StatTile label="Aprobación externa · promedio anual" detalle={periodo} valor={promAprobUlt5} unidad="M USD" />
          <StatTile label="FONPLATA · promedio anual" detalle={periodo} valor={promFonplata} unidad="M USD" acento />
        </div>
        <DataStatus loading={loading} error={error}>
          <ChartPanel
            toolbar={<Leyenda items={LEYENDA} label="Clasificación de la deuda" />}
            table={tabla}
            minHeight={360}
            mobileHeight={560}
            align="top"
          >
            {({ width, height }) => {
              const chartWidth = Math.min(width - ANCHO_ETIQUETA, 860);
              const chartHeight = Math.min(Math.floor((height - 12) / 2), 380);
              const comunes = { width: chartWidth, height: chartHeight, highlightYear: anioResaltado, onHoverYear: setAnioResaltado };
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <StackedBarChart data={datosGraf1} titulo="Todos los plazos" showXAxis={false} {...comunes} />
                    <div style={pillStyle}>Plazo &gt; 0 Años</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <StackedBarChart data={datosGraf2} titulo="Plazo mayor a 13 años" showXAxis {...comunes} />
                    <div style={pillStyle}>Plazo &gt; 13 Años</div>
                  </div>
                </div>
              );
            }}
          </ChartPanel>
        </DataStatus>
      </ChartColumn>
    </SlidePage>
  );
}
