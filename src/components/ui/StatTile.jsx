import { ROJO, TINTA } from '../../lib/tema';

/**
 * Indicador: etiqueta, valor destacado con su unidad y un detalle (período).
 * El valor usa cifras proporcionales (no tabulares) por ser un número grande suelto.
 */
export default function StatTile({ label, detalle, valor, unidad, acento = false }) {
  const texto = valor ? valor.toLocaleString('es-ES', { maximumFractionDigits: 1 }) : '—';
  return (
    <div
      style={{
        flex: '1 1 220px',
        maxWidth: 380,
        boxSizing: 'border-box',
        background: '#fff',
        borderRadius: 10,
        boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
        borderLeft: `3px solid ${acento ? ROJO : '#c2c2c2'}`,
        padding: '0.65em 1em',
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      <span style={{ fontSize: '0.85rem', color: TINTA.secundaria }}>{label}</span>
      <span style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
        <strong style={{ fontSize: '1.6rem', lineHeight: 1.15, color: TINTA.primaria, fontWeight: 650 }}>{texto}</strong>
        <span style={{ fontSize: '0.9rem', color: TINTA.secundaria, whiteSpace: 'nowrap' }}>{unidad}</span>
      </span>
      {detalle && <span style={{ fontSize: '0.78rem', color: TINTA.secundaria }}>{detalle}</span>}
    </div>
  );
}
