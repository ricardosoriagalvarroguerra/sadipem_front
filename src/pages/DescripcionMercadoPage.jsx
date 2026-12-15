import { useMemo, useState } from 'react';
import ScatterPlot from '../components/charts/ScatterPlot';
import SlidePage, { ChartColumn, ChartPanel, InfoCard } from '../components/layout/SlidePage';
import DataStatus from '../components/ui/DataStatus';
import Leyenda from '../components/ui/Leyenda';
import Tabs from '../components/ui/Tabs';
import { useDatos } from '../hooks/useApi';
import { ROJO } from '../lib/config';
import { operacionesMercado } from '../lib/mercado';
import { colorAcreedor, fmtM, FORMA_ACREEDOR, GRIS_CONTEXTO } from '../lib/tema';

const VISTAS = [
  { value: 'todos', label: 'Todos' },
  { value: 'externos', label: 'Externos' },
  { value: 'internos', label: 'Internos' },
];

const ACREEDORES_POR_VISTA = {
  todos: ['BIRF', 'BID', 'CAF', 'FONPLATA', 'Caixa', 'NDB', 'BNDS'],
  externos: ['BIRF', 'BID', 'CAF', 'FONPLATA'],
  internos: ['Caixa', 'BNDS', 'FONPLATA'],
};

// En Externos/Internos se pinta FONPLATA en rojo y el resto en gris.
const COLOR_OVERRIDE = {
  todos: {},
  externos: { BIRF: GRIS_CONTEXTO, BID: GRIS_CONTEXTO, CAF: GRIS_CONTEXTO, FONPLATA: ROJO },
  internos: { Caixa: GRIS_CONTEXTO, BNDS: GRIS_CONTEXTO, FONPLATA: ROJO },
};

// Acreedores ocultos al entrar a cada vista (se pueden activar desde la leyenda).
const OCULTOS_INICIALES = {
  todos: ['BIRF', 'BID', 'NDB', 'BNDS'],
  externos: [],
  internos: [],
};

const LIMITE_MAXIMO = 750; // millones USD
const Y_MAX_INICIAL = 115;
// Ancho fijo del slider a la izquierda del gráfico.
const ANCHO_SLIDER = 84;
// Márgenes superior + inferior del área de puntos dentro del SVG (ScatterPlot).
const MARGEN_SUPERIOR = 34;
const MARGEN_VERTICAL = 78;

const COLUMNAS = [
  { key: 'ente', label: 'Ente' },
  { key: 'acreedor', label: 'Acreedor' },
  { key: 'millones', label: 'Monto', numeric: true, format: v => `${fmtM(v, 2)} USD` },
  { key: 'plazo', label: 'Plazo (años)', numeric: true, format: v => v.toLocaleString('es-ES', { maximumFractionDigits: 1 }) },
  { key: 'year', label: 'Año', numeric: true },
];

export default function DescripcionMercadoPage({ onBack, onNext }) {
  const [vista, setVista] = useState('todos');
  const [ocultos, setOcultos] = useState(OCULTOS_INICIALES.todos);
  const [yMax, setYMax] = useState(Y_MAX_INICIAL);
  const [resaltado, setResaltado] = useState(null);
  const { data: datos, loading, error } = useDatos();

  const acreedoresMostrar = ACREEDORES_POR_VISTA[vista];
  const acreedoresFiltrados = useMemo(
    () => acreedoresMostrar.filter(a => !ocultos.includes(a)),
    [acreedoresMostrar, ocultos],
  );

  const leyenda = acreedoresMostrar.map(a => ({
    key: a,
    label: a,
    color: COLOR_OVERRIDE[vista][a] || colorAcreedor(a),
    forma: FORMA_ACREEDOR[a],
    activo: !ocultos.includes(a),
  }));

  const tabla = useMemo(() => ({
    caption: 'Operaciones con garantía soberana de los acreedores visibles',
    columns: COLUMNAS,
    initialSort: { key: 'millones', dir: 'desc' },
    rows: operacionesMercado(datos, acreedoresFiltrados),
  }), [datos, acreedoresFiltrados]);

  function cambiarVista(nueva) {
    setVista(nueva);
    setOcultos(OCULTOS_INICIALES[nueva]);
  }

  function toggleAcreedor(acreedor) {
    setOcultos(prev => (prev.includes(acreedor) ? prev.filter(a => a !== acreedor) : [...prev, acreedor]));
  }

  return (
    <SlidePage onBack={onBack} onNext={onNext}>
      <InfoCard title="Descripción de Mercado">
        <Tabs label="Tipo de acreedor" options={VISTAS} value={vista} onChange={cambiarVista} style={{ marginBottom: 18, marginTop: 0 }} />
        <div style={{ color: '#222', fontSize: '1.13em', width: '100%' }}>
          <span style={{ display: 'block', marginTop: '1.2em' }}>
            <b style={{ color: ROJO }}>FONPLATA</b> muestra una “columna” muy definida entre 14 y 20 años de plazo y 20‑60 M USD de monto. La concentración es notable: la mayoría de sus operaciones se agrupan en ese rango, con una mediana de unos 17 años y 40 M USD aprox.<br /><br />
            Por debajo de 10 M USD dominan los créditos de Caixa, mientras que a partir de 80 M USD destacan BNDS y, en menor medida, CAF. <b>Caixa también ofrece préstamos de montos menores con vencimientos de 20 a 25 años.</b>
          </span>
        </div>
      </InfoCard>

      <ChartColumn>
        <DataStatus loading={loading} error={error}>
          <ChartPanel
            toolbar={<Leyenda items={leyenda} onToggle={toggleAcreedor} onHover={setResaltado} label="Acreedores (clic para mostrar u ocultar)" />}
            table={tabla}
            minHeight={420}
            mobileHeight={520}
          >
            {({ width, height }) => {
              // 20 px arriba para el valor del slider, que va por encima del gráfico.
              const chartHeight = Math.min(height - 20, 760);
              const chartWidth = Math.min(width - ANCHO_SLIDER, 1100);
              const plotHeight = chartHeight - MARGEN_VERTICAL;
              return (
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-start', paddingTop: 20 }}>
                  {/* Slider vertical: fija el máximo del eje Y; mide lo mismo que el área de puntos. */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: ANCHO_SLIDER, marginTop: MARGEN_SUPERIOR - 36 }}>
                    <output htmlFor="slider-ymax" style={{ marginBottom: 8, fontSize: 13, color: '#191919', fontWeight: 600, background: '#fff', borderRadius: 8, boxShadow: '0 1px 6px #0002', padding: '3px 10px', minWidth: 60, textAlign: 'center', fontVariantNumeric: 'tabular-nums' }}>
                      {yMax.toLocaleString('es-ES', { maximumFractionDigits: 0 })} M
                    </output>
                    <input
                      id="slider-ymax"
                      type="range"
                      className="slider-ymax"
                      min={1}
                      max={LIMITE_MAXIMO}
                      step={1}
                      value={yMax}
                      onChange={e => setYMax(Number(e.target.value))}
                      style={{ width: 28, height: plotHeight, '--slider-h': `${plotHeight}px`, accentColor: ROJO, cursor: 'pointer', border: 'none', display: 'block' }}
                      aria-label="Máximo del eje Y (millones USD)"
                    />
                  </div>
                  <ScatterPlot
                    datos={datos}
                    width={chartWidth}
                    height={chartHeight}
                    acreedoresMostrar={acreedoresFiltrados}
                    colorOverride={COLOR_OVERRIDE[vista]}
                    yMax={yMax}
                    resaltado={resaltado}
                  />
                </div>
              );
            }}
          </ChartPanel>
        </DataStatus>
      </ChartColumn>
    </SlidePage>
  );
}
