import { TINTA } from '../../lib/tema';
import Simbolo from './Simbolo';

/**
 * Leyenda en una fila. Si recibe `onToggle`, cada ítem es un botón que muestra u
 * oculta la serie; si recibe `onHover`, al pasar el mouse (o enfocar con
 * teclado) se resalta la serie en el gráfico.
 *
 * items: [{ key, label, color, forma?, activo?, detalle? }]
 */
export default function Leyenda({ items, onToggle, onHover, label = 'Leyenda', style }) {
  const interactiva = Boolean(onToggle || onHover);
  return (
    <ul
      aria-label={label}
      style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', listStyle: 'none', margin: 0, padding: 0, alignItems: 'center', ...style }}
      onMouseLeave={onHover ? () => onHover(null) : undefined}
    >
      {items.map(item => {
        const activo = item.activo !== false;
        const contenido = (
          <>
            <Simbolo forma={item.forma} color={item.color} />
            <span style={{ color: activo ? TINTA.primaria : TINTA.secundaria, textDecoration: activo ? 'none' : 'line-through' }}>
              {item.label}
            </span>
            {item.detalle && <span style={{ color: TINTA.secundaria }}>{item.detalle}</span>}
          </>
        );
        return (
          <li key={item.key}>
            {interactiva ? (
              <button
                type="button"
                className="leyenda-item"
                aria-pressed={onToggle ? activo : undefined}
                title={onToggle ? (activo ? `Ocultar ${item.label}` : `Mostrar ${item.label}`) : undefined}
                onClick={onToggle ? () => onToggle(item.key) : undefined}
                onMouseEnter={onHover ? () => onHover(item.key) : undefined}
                onFocus={onHover ? () => onHover(item.key) : undefined}
                onBlur={onHover ? () => onHover(null) : undefined}
                style={{ opacity: activo ? 1 : 0.55, cursor: onToggle ? 'pointer' : 'default' }}
              >
                {contenido}
              </button>
            ) : (
              <span className="leyenda-item">{contenido}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
