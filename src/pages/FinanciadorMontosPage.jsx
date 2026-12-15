import { useMemo, useState } from 'react';
import BoxPlot from '../components/charts/BoxPlot';
import SlidePage, { ChartColumn, ChartPanel, InfoCard } from '../components/layout/SlidePage';
import DataStatus from '../components/ui/DataStatus';
import Leyenda from '../components/ui/Leyenda';
import Tabs from '../components/ui/Tabs';
import { useDatos } from '../hooks/useApi';
import { ACREEDORES } from '../lib/acreedores';
import { estadisticasBoxplot, operacionesPorAcreedor } from '../lib/boxplot';
import { ROJO } from '../lib/config';
import { fmtM } from '../lib/tema';

const LEYENDA = [
  { key: 'FONPLATA', label: 'FONPLATA', color: ROJO, forma: 'rect' },
  { key: 'otros', label: 'Otros acreedores', color: '#8f8f8f', forma: 'rect' },
];

const fmt = v => (v == null ? '—' : fmtM(v));
const COLUMNAS = [
  { key: 'acreedor', label: 'Acreedor' },
  { key: 'n', label: 'Operaciones', numeric: true },
  { key: 'min', label: 'Mín.', numeric: true, format: fmt },
  { key: 'q1', label: 'Q1', numeric: true, format: fmt },
  { key: 'median', label: 'Mediana', numeric: true, format: fmt },
  { key: 'q3', label: 'Q3', numeric: true, format: fmt },
  { key: 'max', label: 'Máx.', numeric: true, format: fmt },
  { key: 'atipicos', label: 'Atípicos', numeric: true },
];

const VISTAS = [
  { value: 'exteriores', label: 'Actores Exteriores' },
  { value: 'internos', label: 'Actores Internos' },
  { value: 'todos', label: 'Todos' },
];

export default function FinanciadorMontosPage({ onBack, onNext }) {
  const [vista, setVista] = useState('exteriores');
  const { data: datos, loading, error } = useDatos();
  const acreedores = ACREEDORES[vista];
  const tabla = useMemo(() => ({
    caption: 'Monto por operación (millones USD), municipios con garantía soberana',
    columns: COLUMNAS,
    initialSort: { key: 'median', dir: 'desc' },
    rows: estadisticasBoxplot(operacionesPorAcreedor(datos, acreedores), acreedores)
      .filter(c => c.stats)
      .map(c => ({ id: c.acreedor, acreedor: c.acreedor, ...c.stats, atipicos: c.outliers.length })),
  }), [datos, acreedores]);

  return (
    <SlidePage onBack={onBack} onNext={onNext}>
      <InfoCard title="Financiador por Montos">
        <div style={{ color: '#222', fontSize: '1.13em', width: '100%' }}>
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

      <ChartColumn>
        <Tabs
          label="Tipo de acreedor"
          options={VISTAS}
          value={vista}
          onChange={setVista}
          style={{ marginTop: 'clamp(0px, 4vh, 40px)', marginBottom: 'clamp(8px, 3vh, 32px)', justifyContent: 'center' }}
        />
        <DataStatus loading={loading} error={error}>
          <ChartPanel toolbar={<Leyenda items={LEYENDA} label="Colores" />} table={tabla} minHeight={340}>
            {({ width, height }) => (
              <BoxPlot datos={datos} width={Math.min(width, 900)} height={Math.min(height, 620)} acreedoresMostrar={acreedores} />
            )}
          </ChartPanel>
        </DataStatus>
      </ChartColumn>
    </SlidePage>
  );
}
