import { useMemo, useState } from 'react';
import { TINTA } from '../../lib/tema';

/**
 * Tabla de datos ordenable: la vista accesible de cada gráfico.
 * columns: [{ key, label, numeric?, format?(valor, fila) }]
 */
export default function DataTable({ columns, rows, caption, initialSort, height, style }) {
  const [sort, setSort] = useState(initialSort || null); // { key, dir: 'asc'|'desc' }

  const ordenadas = useMemo(() => {
    if (!sort) return rows;
    const factor = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const va = a[sort.key];
      const vb = b[sort.key];
      if (va == null) return 1;
      if (vb == null) return -1;
      return (typeof va === 'number' ? va - vb : String(va).localeCompare(String(vb), 'es')) * factor;
    });
  }, [rows, sort]);

  function ordenarPor(key, numeric) {
    setSort(prev => (prev?.key === key
      ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
      : { key, dir: numeric ? 'desc' : 'asc' }));
  }

  return (
    <div className="tabla-datos" style={{ maxHeight: height, width: '100%', ...style }}>
      <table>
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            {columns.map(col => {
              const activo = sort?.key === col.key;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={activo ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  style={{ textAlign: col.numeric ? 'right' : 'left' }}
                >
                  <button type="button" onClick={() => ordenarPor(col.key, col.numeric)}>
                    {col.label}
                    <span aria-hidden="true" style={{ color: activo ? TINTA.primaria : '#c2c2c2', marginLeft: 4 }}>
                      {activo ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {ordenadas.map((fila, i) => (
            <tr key={fila.id ?? i}>
              {columns.map(col => (
                <td key={col.key} className={col.numeric ? 'num' : undefined}>
                  {col.format ? col.format(fila[col.key], fila) : fila[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
