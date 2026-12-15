import * as d3 from 'd3';
import { useMemo } from 'react';
import StackedBarChart from '../components/charts/StackedBarChart';
import SlidePage, { ChartArea, ChartColumn, InfoCard } from '../components/layout/SlidePage';
import DataStatus from '../components/ui/DataStatus';
import { useDatos } from '../hooks/useApi';
import useWindowSize from '../hooks/useWindowSize';
import { GRIS, ROJO } from '../lib/config';
import { getYear } from '../lib/format';

const COLOR_MAP = { Externo: ROJO, Interno: GRIS };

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
  if (ultimoAnio == null) return { promAprobUlt5: null, promFonplata: null, tablaPlazos: [] };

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
      porcentajeExterna: enRango.length > 0 ? ((100 * externos) / enRango.length).toFixed(1) : '0.0',
    };
  });

  return { promAprobUlt5, promFonplata, tablaPlazos };
}

const metricStyle = {
  background: '#f3f4f7',
  color: '#444',
  fontSize: '0.98rem',
  fontWeight: 500,
  borderRadius: 0,
  padding: '0.7em 1.6em 0.7em 1.2em',
  boxShadow: '0 1px 6px #0001',
  display: 'flex',
  alignItems: 'center',
  flex: '1 1 240px',
  maxWidth: 380,
  boxSizing: 'border-box',
  position: 'relative',
  fontFamily: 'inherit',
  border: 'none',
  marginRight: 0,
};

function Metrica({ label, valor }) {
  return (
    <div style={metricStyle}>
      <span style={{ fontWeight: 400, color: '#444', marginRight: 8 }}>{label}</span>
      <span style={{ fontWeight: 700, color: ROJO, fontSize: '1.25em', marginLeft: 8 }}>
        {valor ? valor.toLocaleString('es-ES', { maximumFractionDigits: 1 }) : '--'}
      </span>
      <span style={{ fontWeight: 500, color: ROJO, fontSize: '0.98em', marginLeft: 4, whiteSpace: 'nowrap' }}>M USD</span>
    </div>
  );
}

// Etiqueta vertical; con writing-mode ocupa solo su ancho real (rotada con
// transform reservaba ~130 px de ancho y le quitaba lugar al gráfico).
const pillStyle = {
  border: `2px solid ${ROJO}`,
  borderRadius: 20,
  color: ROJO,
  fontSize: '0.95rem',
  fontWeight: 500,
  letterSpacing: '0.01em',
  padding: '1.2em 0.2em',
  minHeight: 120,
  boxSizing: 'border-box',
  textAlign: 'center',
  whiteSpace: 'nowrap',
  writingMode: 'vertical-rl',
};

function GraficoConEtiqueta({ etiqueta, width, height, ...props }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <StackedBarChart colorMap={COLOR_MAP} width={width} height={height} {...props} />
      <div style={pillStyle}>{etiqueta}</div>
    </div>
  );
}

// Ancho de la etiqueta vertical más el espacio que la separa del gráfico.
const ANCHO_ETIQUETA = 52;

export default function BrasilPage({ onBack, onNext }) {
  const { data: datos, loading, error } = useDatos();
  const { isMobile } = useWindowSize();

  const datosMunicipio = useMemo(() => datos.filter(d => d.tipo_ente === 'Município'), [datos]);
  const datosGraf1 = useMemo(() => datosMunicipio.filter(d => getYear(d.fecha_contratacion) !== 2009), [datosMunicipio]);
  const datosGraf2 = useMemo(() => datosMunicipio.filter(d => d.tiempo_prestamo > 13), [datosMunicipio]);
  const { promAprobUlt5, promFonplata, tablaPlazos } = useMemo(() => calcularMetricas(datosMunicipio), [datosMunicipio]);

  return (
    <SlidePage onBack={onBack} onNext={onNext}>
      <InfoCard title="Externo Vs Interno">
        <div style={{ color: '#222', fontSize: '1.13em', width: '100%' }}>
          Entre 2010 y 2024 la mayor parte de la deuda municipal fue <span style={{ color: GRIS, fontWeight: 'bold' }}>interna</span>. El recurso <span style={{ color: ROJO, fontWeight: 'bold' }}>externo</span> gana peso en picos concretos de 2016 a 2018, por ejemplo. En 2024 vuelve a incrementarse la franja externa.
          <br /><br />
          <div style={{ margin: '0.7em 0', width: '100%' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: '0.88em', background: '#fafbfc' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', borderBottom: '2px solid #ddd', padding: '0.22em 0.5em', fontWeight: 600, color: '#222' }}>Plazo</th>
                  <th style={{ textAlign: 'left', borderBottom: '2px solid #ddd', padding: '0.22em 0.5em', fontWeight: 600, color: '#222' }}>% Externa</th>
                </tr>
              </thead>
              <tbody>
                {tablaPlazos.map(row => (
                  <tr key={row.plazo}>
                    <td style={{ borderBottom: '1px solid #eee', padding: '0.22em 0.5em', color: '#222' }}>{row.plazo}</td>
                    <td style={{ borderBottom: '1px solid #eee', padding: '0.22em 0.5em', color: ROJO, fontWeight: 600 }}>{row.porcentajeExterna}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <span style={{ display: 'block', marginTop: '1.2em' }}>
            En plazos más largos, el patrón se <b>invierte</b>: tres de cada cuatro reales provienen del exterior, en donde se encuentran nuestros pares multilaterales.
          </span>
        </div>
      </InfoCard>

      <ChartColumn>
        <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch', gap: isMobile ? 12 : 24, marginBottom: 10 }}>
          <Metrica label="Aprobación Prom. Anual" valor={promAprobUlt5} />
          <Metrica label="Fonplata Prom. Anual" valor={promFonplata} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 18, justifyContent: 'center', width: '100%' }}>
          <span style={{ color: ROJO, fontWeight: 600, fontSize: '1.01rem', letterSpacing: '0.01em' }}>Externo</span>
          <span style={{ color: GRIS, fontWeight: 600, fontSize: '1.01rem', letterSpacing: '0.01em' }}>Interno</span>
        </div>
        <DataStatus loading={loading} error={error}>
          <ChartArea minHeight={360} mobileHeight={560} align="top">
            {({ width, height }) => {
              const chartWidth = Math.min(width - ANCHO_ETIQUETA, 860);
              const chartHeight = Math.min(Math.floor((height - 8) / 2), 380);
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <GraficoConEtiqueta etiqueta="Plazo > 0 Años" data={datosGraf1} width={chartWidth} height={chartHeight} showXAxis={false} extendRefLinesDown />
                  <GraficoConEtiqueta etiqueta="Plazo > 13 Años" data={datosGraf2} width={chartWidth} height={chartHeight} showXAxis showXAxisTicksOnly />
                </div>
              );
            }}
          </ChartArea>
        </DataStatus>
      </ChartColumn>
    </SlidePage>
  );
}
