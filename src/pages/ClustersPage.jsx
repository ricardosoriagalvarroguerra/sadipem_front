import { Fragment, useState } from 'react';
import ClusterScatter from '../components/charts/ClusterScatter';
import SlidePage, { ChartColumn, InfoCard } from '../components/layout/SlidePage';
import Tabs from '../components/ui/Tabs';
import { CLUSTER_INSIGHTS, CLUSTERS_DATA } from '../data/clusters';
import useWindowSize from '../hooks/useWindowSize';

const VISTAS = [
  { value: 'clusters', label: 'Clusters' },
  { value: 'insights', label: 'Insights' },
];

const thStyle = { textAlign: 'left', padding: '8px 6px', fontWeight: 700, color: '#111', fontSize: 12 };
const tdStyle = { padding: '8px 6px', fontWeight: 400 };

/** Varias líneas en una celda, separadas por saltos de línea. */
function Lineas({ items }) {
  return items.map((item, i) => (
    <Fragment key={item}>
      {i > 0 && <br />}
      {item}
    </Fragment>
  ));
}

function ClusterInsightsTable() {
  return (
    <div style={{ width: 750, height: 480, margin: '0 auto', background: '#fff', borderRadius: 10, boxShadow: '0 4px 24px #0001', padding: '1.2rem 1.2rem 1.2rem 1.2rem', fontSize: 12, overflowY: 'auto', overflowX: 'auto', display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr style={{ background: '#f7f7f9' }}>
            <th style={thStyle}>Cluster</th>
            <th style={thStyle}>Monto Promedio (USD)</th>
            <th style={thStyle}>Plazo Promedio (años)</th>
            <th style={thStyle}>Deudor</th>
            <th style={thStyle}>Sectores Principales</th>
            <th style={thStyle}>Acreedores Principales</th>
          </tr>
        </thead>
        <tbody>
          {CLUSTER_INSIGHTS.map(row => (
            <tr key={row.cluster} className="fila-resaltable" style={{ borderBottom: '1px solid #eee' }}>
              <td style={{ ...tdStyle, fontWeight: 600, color: row.color, fontSize: 12 }}>
                {row.cluster}: {row.nombre}
              </td>
              <td style={tdStyle}>{row.monto}</td>
              {/* Antes se mostraba parseInt(plazo): "16,7" aparecía como 16. */}
              <td style={tdStyle}>{row.plazo}</td>
              <td style={tdStyle}><Lineas items={row.deudor} /></td>
              <td style={tdStyle}><Lineas items={row.sectores} /></td>
              <td style={tdStyle}><Lineas items={row.acreedores} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ClustersPage({ onBack, onNext }) {
  const [vista, setVista] = useState('clusters');
  const { width: windowWidth, isMobile } = useWindowSize();
  const chartWidth = Math.min(750, windowWidth - (isMobile ? 40 : 200));

  return (
    <SlidePage onBack={onBack} onNext={onNext} navTop={[60, 80]} navBottom={[40, 40]}>
      <InfoCard title="Mercado Tripartito">
        <div style={{ color: '#444', fontSize: '1.04rem', marginBottom: 18, lineHeight: 1.6 }}>
          El primer grupo incluye operaciones <b>urbanas y sanitarias</b> de mayor tamaño (72% municipios, 28% estados), con USD 51,7 millones de monto promedio y 16,7 años de plazo. <b>Destacan CAF y FONPLATA</b> como principales acreedores (37% y 25%), financiando desarrollo urbano, saneamiento y agua.<br /><br />
          El segundo grupo agrupa los <b>créditos municipales clásicos</b>: 99% municipios, con montos promedio de USD 3,5 millones y plazos de 21 años, enfocados sobre todo en transporte (56%) y financiados casi exclusivamente por Caixa (84%).<br /><br />
          El tercer grupo reúne los <b>mega-proyectos estatales</b> (70% estados, 30% municipios grandes), de USD 74,3 millones promedio y 25 años de plazo, con fuerte concentración en BID (74%) y BIRF (21%) como financiadores y enfoque en proyectos multifocales, transporte y salud.
        </div>
      </InfoCard>

      <ChartColumn marginTop={[20, '3.7rem']}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 24, width: '100%' }}>
          <Tabs label="Vista" options={VISTAS} value={vista} onChange={setVista} />
        </div>
        <div style={{ width: '100%', height: 600, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#888', fontSize: '1.2rem', background: 'transparent' }}>
          {vista === 'clusters' ? (
            <ClusterScatter data={CLUSTERS_DATA} width={chartWidth} height={600} />
          ) : (
            <div style={{ width: '100%' }}><ClusterInsightsTable /></div>
          )}
        </div>
      </ChartColumn>
    </SlidePage>
  );
}
