import { useState } from 'react';
import BoxPlot from '../components/charts/BoxPlot';
import SlidePage, { ChartColumn, InfoCard } from '../components/layout/SlidePage';
import DataStatus from '../components/ui/DataStatus';
import Tabs from '../components/ui/Tabs';
import { useDatos } from '../hooks/useApi';
import useWindowSize from '../hooks/useWindowSize';
import { ACREEDORES } from '../lib/acreedores';
import { ROJO } from '../lib/config';

const VISTAS = [
  { value: 'exteriores', label: 'Actores Exteriores' },
  { value: 'internos', label: 'Actores Internos' },
  { value: 'todos', label: 'Todos' },
];

export default function FinanciadorMontosPage({ onBack, onNext }) {
  const [vista, setVista] = useState('exteriores');
  const { data: datos, loading, error } = useDatos();
  const { width: windowWidth, isMobile } = useWindowSize();
  const chartWidth = Math.min(700, windowWidth - (isMobile ? 40 : 200));

  return (
    <SlidePage onBack={onBack} onNext={onNext}>
      <InfoCard title="Financiador por Montos">
        <div style={{ color: '#222', fontSize: '1.13rem', width: '100%' }}>
          <span style={{ display: 'block', marginTop: '1.2em' }}>
            <span style={{ color: ROJO, fontWeight: 700 }}>FONPLATA</span> se ubica en la franja media del ecosistema financiero: supera con holgura a los bancos nacionales (Caixa y, en buena medida, BNDES) pero queda por debajo de los grandes multilaterales.
          </span>
          <span style={{ display: 'block', marginTop: '1.2em' }}>
            Estratégicamente, actúa como <b>bisagra entre la banca de desarrollo local y los MDB&apos;s</b>: ofrece montos moderados de 10-50 M USD que cubren el vacío entre préstamos pequeños y grandes, cofinanciando fases o componentes específicos.
          </span>
          <span style={{ display: 'block', marginTop: '1.2em' }}>
            <b>En síntesis:</b> FONPLATA no compite por volumen con el BID o el BIRF, pero sobresale como el actor con mayor “potencia” dentro del segmento interno y como un socio predecible para proyectos de tamaño medio en el entorno subnacional.
          </span>
        </div>
      </InfoCard>

      <ChartColumn marginLeft={56} marginTop={[60, 140]}>
        <Tabs
          label="Tipo de acreedor"
          options={VISTAS}
          value={vista}
          onChange={setVista}
          style={{ marginBottom: 40, justifyContent: 'center', marginTop: -16 }}
        />
        <div style={{ width: '100%', height: 400, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888', fontSize: '1.2rem', background: 'transparent' }}>
          <DataStatus loading={loading} error={error}>
            <BoxPlot datos={datos} width={chartWidth} height={450} acreedoresMostrar={ACREEDORES[vista]} />
          </DataStatus>
        </div>
      </ChartColumn>
    </SlidePage>
  );
}
