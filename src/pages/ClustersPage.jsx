import { Fragment, useState } from 'react';
import ClusterScatter from '../components/charts/ClusterScatter';
import SlidePage, { ChartArea, ChartColumn, InfoCard } from '../components/layout/SlidePage';
import Leyenda from '../components/ui/Leyenda';
import Tabs from '../components/ui/Tabs';
import { CLUSTER_COLORS, CLUSTER_INSIGHTS, CLUSTERS_DATA } from '../data/clusters';
import { TINTA } from '../lib/tema';

const VISTAS = [
  { value: 'clusters', label: 'Clusters' },
  { value: 'insights', label: 'Insights' },
];

const LEYENDA = CLUSTER_INSIGHTS.map(c => ({
  key: c.cluster,
  label: `${c.cluster} · ${c.nombre}`,
  color: CLUSTER_COLORS[c.cluster],
  forma: 'circle',
}));

const thStyle = { textAlign: 'left', padding: '10px 10px', fontWeight: 600, color: TINTA.primaria, fontSize: 12, borderBottom: '1px solid #c2c2c2', position: 'sticky', top: 0, background: '#fff', verticalAlign: 'bottom' };
const tdStyle = { padding: '10px 10px', fontWeight: 400, color: TINTA.primaria, verticalAlign: 'top', borderBottom: '1px solid #ededed' };

/** Varias líneas en una celda, separadas por saltos de línea. */
function Lineas({ items }) {
  return items.map((item, i) => (
    <Fragment key={item}>
      {i > 0 && <br />}
      {item}
    </Fragment>
  ));
}

function ClusterInsightsTable({ height }) {
  return (
    <div className="tabla-datos" style={{ width: '100%', maxWidth: 900, maxHeight: height, boxSizing: 'border-box', margin: '0 auto', fontSize: 12 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr>
            <th scope="col" style={thStyle}>Cluster</th>
            <th scope="col" style={{ ...thStyle, textAlign: 'right' }}>Monto promedio (USD)</th>
            <th scope="col" style={{ ...thStyle, textAlign: 'right' }}>Plazo promedio (años)</th>
            <th scope="col" style={thStyle}>Deudor</th>
            <th scope="col" style={thStyle}>Sectores principales</th>
            <th scope="col" style={thStyle}>Acreedores principales</th>
          </tr>
        </thead>
        <tbody>
          {CLUSTER_INSIGHTS.map(row => (
            <tr key={row.cluster} className="fila-resaltable">
              <th scope="row" style={{ ...tdStyle, fontWeight: 600, textAlign: 'left', position: 'static', background: 'transparent' }}>
                <span style={{ display: 'inline-flex', alignItems: 'flex-start', gap: 8 }}>
                  <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: '50%', background: row.color, flex: 'none', marginTop: 4 }} />
                  <span>{row.cluster} · {row.nombre}</span>
                </span>
              </th>
              <td style={{ ...tdStyle, textAlign: 'right', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{row.monto}</td>
              {/* Antes se mostraba parseInt(plazo): "16,7" aparecía como 16. */}
              <td style={{ ...tdStyle, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{row.plazo}</td>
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
  const [resaltado, setResaltado] = useState(null);

  return (
    <SlidePage onBack={onBack} onNext={onNext}>
      <InfoCard title="Mercado Tripartito">
        <div style={{ color: '#444', fontSize: '1.04em', marginBottom: 18, lineHeight: 1.6 }}>
          El primer grupo incluye operaciones <b>urbanas y sanitarias</b> de mayor tamaño (72% municipios, 28% estados), con USD 51,7 millones de monto promedio y 16,7 años de plazo. <b>Destacan CAF y FONPLATA</b> como principales acreedores (37% y 25%), financiando desarrollo urbano, saneamiento y agua.<br /><br />
          El segundo grupo agrupa los <b>créditos municipales clásicos</b>: 99% municipios, con montos promedio de USD 3,5 millones y plazos de 21 años, enfocados sobre todo en transporte (56%) y financiados casi exclusivamente por Caixa (84%).<br /><br />
          El tercer grupo reúne los <b>mega-proyectos estatales</b> (70% estados, 30% municipios grandes), de USD 74,3 millones promedio y 25 años de plazo, con fuerte concentración en BID (74%) y BIRF (21%) como financiadores y enfoque en proyectos multifocales, transporte y salud.
        </div>
      </InfoCard>

      <ChartColumn>
        <Tabs label="Vista" options={VISTAS} value={vista} onChange={setVista} style={{ justifyContent: 'center', marginBottom: 'clamp(4px, 1.5vh, 16px)' }} />
        {vista === 'clusters' && (
          <Leyenda items={LEYENDA} onHover={setResaltado} label="Clusters (pasa el mouse para resaltar)" style={{ justifyContent: 'center' }} />
        )}
        <ChartArea minHeight={400} mobileHeight={520}>
          {({ width, height }) => (vista === 'clusters'
            ? <ClusterScatter data={CLUSTERS_DATA} width={Math.min(width, 1000)} height={Math.min(height, 760)} resaltado={resaltado} />
            : <ClusterInsightsTable height={Math.min(height, 640)} />)}
        </ChartArea>
      </ChartColumn>
    </SlidePage>
  );
}
