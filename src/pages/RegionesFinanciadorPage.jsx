import { useMemo, useState } from 'react';
import MapaBrasil from '../components/charts/MapaBrasil';
import SlidePage, { ChartColumn, ChartPanel, InfoCard } from '../components/layout/SlidePage';
import DataStatus from '../components/ui/DataStatus';
import { useValoresEnte } from '../hooks/useApi';
import { nombreFinanciadorCorto, normalizaAcreedor } from '../lib/acreedores';
import { ROJO } from '../lib/config';
import { fmtUsdM } from '../lib/tema';

const MODOS = [
  { value: 'montos', label: 'Montos' },
  { value: 'financiador', label: 'Financiador' },
  { value: 'sectores', label: 'Sectores' },
];

const TEXTOS = {
  montos: (
    <>
      <p>El financiamiento con garantía soberana y a largo plazo se concentra en el <b>Sudeste</b> y el <b>Nordeste</b>, que reúnen el 66.6% del monto aprobado entre 2019 y 2024. Este protagonismo responde a su peso económico y capacidad para estructurar grandes proyectos.</p>
      <p>El <b>Nordeste</b> lidera en cantidad de operaciones, pero con montos menores, mientras que el <b>Sudeste</b> y el <b>Norte</b> destacan por proyectos de mayor escala. Esto sugiere una estrategia más diversificada en el <b>Nordeste</b> y una orientación a grandes inversiones en las otras regiones.</p>
      <p><b>Sul</b> y <b>Centro-Oeste</b> tienen una participación marginal, posiblemente por menor demanda o capacidad técnica. El <b>Norte</b>, aunque con pocas operaciones, sobresale por su alto valor promedio, reflejando apuestas estratégicas puntuales. </p>
    </>
  ),
  financiador: (
    <>
      <p>En el <b>Sudeste</b>, el financiamiento lo dominan organismos multilaterales como el BID y el BIRF, seguidos por Caixa y el NDB. Su peso refleja la capacidad de la región para atraer y ejecutar operaciones de gran escala.</p>
      <p>En el <b>Nordeste</b>, el panorama es más plural. Además del BID y el BIRF, destacan CAF, FONPLATA, AFD y BNDES, lo que indica un entorno más competitivo y colaborativo entre multilaterales y bancos regionales.</p>
      <p>En el <b>Norte</b>, <b>Centro-Oeste</b> y <b>Sul</b>, una sola operación de un actor como BID, BIRF o FONPLATA suele concentrar la mayor parte del financiamiento, evidenciando una menor actividad, pero fuerte dependencia de acuerdos puntuales con grandes acreedores.</p>
    </>
  ),
  sectores: (
    <>
      <p><b>En el Sudeste</b>, el financiamiento se concentra principalmente en intermediación financiera, urbanismo y transporte, sectores que dominan el volumen aprobado y reflejan un enfoque en infraestructura urbana y financiera.</p>
      <p><b>El Nordeste</b> muestra una mayor diversidad sectorial, destacándose urbanismo, transporte, saneamiento y agua potable. Esta región combina muchas operaciones con una orientación clara hacia servicios básicos y modernización territorial.</p>
      <p><b>En el Norte, Centro-Oeste y Sul</b>, el financiamiento también prioriza urbanismo, saneamiento y agua potable, aunque con variaciones: en el Norte y Centro-Oeste se observan operaciones grandes pero menos frecuentes, mientras que el Sul presenta montos más bajos y proyectos más fragmentados.</p>
    </>
  ),
};

const COLUMNAS = [
  { key: 'ente', label: 'Ente' },
  { key: 'tipo', label: 'Tipo' },
  { key: 'total', label: 'Monto aprobado', numeric: true, format: v => (v == null ? '—' : fmtUsdM(v)) },
  { key: 'financiador', label: 'Financiador principal' },
  { key: 'sector', label: 'Sector principal' },
];

function botonModoStyle(activo) {
  return {
    background: activo ? ROJO : '#fff',
    color: activo ? '#fff' : ROJO,
    border: `1.5px solid ${ROJO}`,
    borderRadius: 6,
    padding: '0.44em 1.2em',
    fontWeight: 600,
    fontSize: '1em', // escala con el texto de la tarjeta
    cursor: 'pointer',
    boxShadow: activo ? `0 2px 8px ${ROJO}22` : 'none',
    transition: 'all 0.2s',
  };
}

export default function RegionesFinanciadorPage({ onBack, onNext }) {
  const [mapaTipo, setMapaTipo] = useState('montos');
  const { data: valoresEnte, loading, error } = useValoresEnte();
  const [estado, setEstado] = useState(null);
  const tabla = useMemo(() => ({
    caption: 'Operaciones con garantía soberana y plazo mayor a 14 años, 2019–2024',
    columns: COLUMNAS,
    initialSort: { key: 'total', dir: 'desc' },
    rows: valoresEnte.map((v, i) => {
      const fin = v.top_financiadores?.[0]?.nombre_acreedor;
      return {
        id: `${v.ente}-${i}`,
        ente: v.ente,
        tipo: v.tipo_ente === 'Estado' ? 'Estado' : 'Municipio',
        total: v.total_usd,
        financiador: fin ? normalizaAcreedor(fin) || nombreFinanciadorCorto(fin) : '—',
        sector: v.top_sectores?.[0]?.sector || '—',
      };
    }),
  }), [valoresEnte]);

  return (
    <SlidePage onBack={onBack} onNext={onNext}>
      <InfoCard title="Regiones por Financiador">
        <div role="group" aria-label="Variable del mapa" style={{ display: 'flex', flexWrap: 'wrap', gap: 'clamp(8px, 1.2vw, 16px)', marginBottom: 16 }}>
          {MODOS.map(modo => (
            <button
              key={modo.value}
              type="button"
              aria-pressed={mapaTipo === modo.value}
              onClick={() => setMapaTipo(modo.value)}
              style={botonModoStyle(mapaTipo === modo.value)}
            >
              {modo.label}
            </button>
          ))}
        </div>
        <div style={{ color: '#222', fontSize: '0.98em', width: '100%' }}>{TEXTOS[mapaTipo]}</div>
      </InfoCard>

      <ChartColumn>
        <DataStatus loading={loading} error={error}>
          <ChartPanel table={tabla} minHeight={420} mobileHeight={480}>
            {({ width, height }) => (
              // Brasil es casi cuadrado: el mapa no pasa de 1,1× su alto, así la
              // leyenda queda pegada al mapa y no en una esquina vacía.
              <MapaBrasil
                width={Math.min(width, 1100, Math.round(height * 1.1))}
                height={Math.min(height, 900)}
                valoresEnte={valoresEnte}
                mapaTipo={mapaTipo}
                estado={estado}
                onEstadoChange={setEstado}
              />
            )}
          </ChartPanel>
        </DataStatus>
      </ChartColumn>
    </SlidePage>
  );
}
