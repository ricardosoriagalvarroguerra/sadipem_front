import { pathSimbolo } from '../charts/simbolos';

/**
 * Muestra de leyenda: rectángulo (barras, áreas), línea o la forma del punto
 * (dispersión). Solo marca el color; el texto va aparte en tinta normal.
 */
export default function Simbolo({ forma = 'rect', color, size = 12 }) {
  if (forma === 'rect') {
    return <span aria-hidden="true" style={{ display: 'inline-block', width: size, height: size, borderRadius: 3, background: color, flex: 'none' }} />;
  }
  if (forma === 'linea') {
    return <span aria-hidden="true" style={{ display: 'inline-block', width: size + 4, height: 3, borderRadius: 2, background: color, flex: 'none' }} />;
  }
  const r = size / 2 + 1;
  return (
    <svg aria-hidden="true" width={r * 2} height={r * 2} style={{ flex: 'none', overflow: 'visible' }}>
      <path d={pathSimbolo(forma, size * size * 0.62)} transform={`translate(${r},${r})`} fill={color} stroke="#fff" strokeWidth={1} />
    </svg>
  );
}
