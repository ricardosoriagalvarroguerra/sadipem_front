import { useMemo, useState } from 'react';
import ScatterPlot from '../components/charts/ScatterPlot';
import SlidePage, { ChartColumn, InfoCard } from '../components/layout/SlidePage';
import DataStatus from '../components/ui/DataStatus';
import Tabs from '../components/ui/Tabs';
import { useDatos } from '../hooks/useApi';
import useWindowSize from '../hooks/useWindowSize';
import { GRIS, ROJO } from '../lib/config';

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
  externos: { BIRF: GRIS, BID: GRIS, CAF: GRIS, FONPLATA: ROJO },
  internos: { Caixa: GRIS, BNDS: GRIS, FONPLATA: ROJO },
};

// Acreedores ocultos al entrar a cada vista (se pueden activar desde la leyenda).
const OCULTOS_INICIALES = {
  todos: ['BIRF', 'BID', 'NDB', 'BNDS'],
  externos: [],
  internos: [],
};

const LIMITE_MAXIMO = 750; // millones USD
const Y_MAX_INICIAL = 115;
const PLOT_HEIGHT = 500;

export default function DescripcionMercadoPage({ onBack, onNext }) {
  const [vista, setVista] = useState('todos');
  const [ocultos, setOcultos] = useState(OCULTOS_INICIALES.todos);
  const [yMax, setYMax] = useState(Y_MAX_INICIAL);
  const { data: datos, loading, error } = useDatos();
  const { width: windowWidth, isMobile } = useWindowSize();
  const chartWidth = Math.min(650, windowWidth - (isMobile ? 40 : 200));

  const acreedoresMostrar = ACREEDORES_POR_VISTA[vista];
  const acreedoresFiltrados = useMemo(
    () => acreedoresMostrar.filter(a => !ocultos.includes(a)),
    [acreedoresMostrar, ocultos],
  );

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
        <div style={{ color: '#222', fontSize: '1.13rem', width: '100%' }}>
          <span style={{ display: 'block', marginTop: '1.2em' }}>
            <b style={{ color: ROJO }}>FONPLATA</b> muestra una “columna” muy definida entre 14 y 20 años de plazo y 20‑60 M USD de monto. La concentración es notable: la mayoría de sus operaciones se agrupan en ese rango, con una mediana de unos 17 años y 40 M USD aprox.<br /><br />
            Por debajo de 10 M USD dominan los créditos de Caixa, mientras que a partir de 80 M USD destacan BNDS y, en menor medida, CAF. <b>Caixa también ofrece préstamos de montos menores con vencimientos de 20 a 25 años.</b>
          </span>
        </div>
      </InfoCard>

      <ChartColumn marginTop={[60, 100]}>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', width: '100%' }}>
          {/* Slider vertical: fija el máximo del eje Y */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: PLOT_HEIGHT, marginRight: 0, marginTop: 10 }}>
            <div style={{ marginBottom: 8, fontSize: 13, color: ROJO, fontWeight: 700, background: '#fff', borderRadius: 8, boxShadow: '0 2px 8px #0001', padding: '2px 10px', minWidth: 60, textAlign: 'center', letterSpacing: '0.01em' }}>
              {yMax.toLocaleString('es-ES', { maximumFractionDigits: 0 })}M
            </div>
            <input
              type="range"
              className="slider-ymax"
              min={1}
              max={LIMITE_MAXIMO}
              step={1}
              value={yMax}
              onChange={e => setYMax(Number(e.target.value))}
              style={{ width: 28, height: PLOT_HEIGHT, accentColor: ROJO, cursor: 'pointer', border: 'none', display: 'block' }}
              aria-label="Máximo del eje Y (millones USD)"
            />
          </div>
          <div style={{ width: '100%', height: 600, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888', fontSize: '1.2rem', background: 'transparent' }}>
            <DataStatus loading={loading} error={error}>
              <ScatterPlot
                datos={datos}
                width={chartWidth}
                height={600}
                acreedoresMostrar={acreedoresFiltrados}
                colorOverride={COLOR_OVERRIDE[vista]}
                onLegendClick={toggleAcreedor}
                legendActive={a => !ocultos.includes(a)}
                legendOrder={acreedoresMostrar}
                yMax={yMax}
              />
            </DataStatus>
          </div>
        </div>
      </ChartColumn>
    </SlidePage>
  );
}
