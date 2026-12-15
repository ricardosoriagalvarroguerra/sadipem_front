import { GRIS, ROJO } from '../../lib/config';

/**
 * Pestañas de texto subrayadas para cambiar de vista.
 * `options` es una lista de { value, label }.
 */
export default function Tabs({ options, value, onChange, style, label }) {
  return (
    <div role="tablist" aria-label={label} style={{ display: 'flex', alignItems: 'flex-start', gap: 32, ...style }}>
      {options.map(option => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            style={{
              cursor: 'pointer',
              color: active ? ROJO : GRIS,
              fontWeight: active ? 700 : 500,
              fontSize: '1.125rem',
              fontFamily: 'inherit',
              lineHeight: 'inherit',
              background: 'none',
              borderTop: 'none',
              borderLeft: 'none',
              borderRight: 'none',
              borderBottom: active ? `3px solid ${ROJO}` : '2px solid transparent',
              borderRadius: 0,
              padding: '4px 0',
              transition: 'color 0.2s, border-bottom 0.2s',
              letterSpacing: '0.01em',
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
