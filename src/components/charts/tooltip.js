import { TINTA } from '../../lib/tema';

/**
 * Tooltip compartido por los gráficos. Todo el texto se inserta con
 * textContent (los nombres vienen de la API). El valor va destacado y la
 * etiqueta en segundo plano; cada fila lleva una marca corta del color de su serie.
 */
export function crearTooltip() {
  const el = document.createElement('div');
  el.className = 'viz-tooltip';
  el.setAttribute('role', 'tooltip');
  document.body.appendChild(el);

  function marca({ color, forma = 'linea' }) {
    const span = document.createElement('span');
    span.className = `viz-tooltip-marca viz-tooltip-marca--${forma}`;
    span.style.background = color;
    return span;
  }

  /**
   * @param {{x:number, y:number, titulo?:string, subtitulo?:string,
   *   filas?:Array<{color?:string, forma?:string, etiqueta:string, valor:string}>, nota?:string}} opciones
   * x/y en coordenadas de la ventana (clientX/clientY o el centro de un elemento).
   */
  function show({ x, y, titulo, subtitulo, filas = [], nota }) {
    el.replaceChildren();
    if (titulo) {
      const t = document.createElement('div');
      t.className = 'viz-tooltip-titulo';
      t.textContent = titulo;
      el.appendChild(t);
    }
    if (subtitulo) {
      const s = document.createElement('div');
      s.className = 'viz-tooltip-subtitulo';
      s.textContent = subtitulo;
      el.appendChild(s);
    }
    for (const fila of filas) {
      const row = document.createElement('div');
      row.className = 'viz-tooltip-fila';
      if (fila.color) row.appendChild(marca(fila));
      const valor = document.createElement('strong');
      valor.textContent = fila.valor;
      valor.style.color = TINTA.primaria;
      const etiqueta = document.createElement('span');
      etiqueta.textContent = fila.etiqueta;
      row.append(valor, etiqueta);
      el.appendChild(row);
    }
    if (nota) {
      const n = document.createElement('div');
      n.className = 'viz-tooltip-nota';
      n.textContent = nota;
      el.appendChild(n);
    }
    el.style.opacity = '1';
    // Se ubica abajo a la derecha del puntero y se da vuelta si no entra.
    const { width, height } = el.getBoundingClientRect();
    const margen = 14;
    let left = x + margen;
    let top = y + margen;
    if (left + width > window.innerWidth - 8) left = x - width - margen;
    if (top + height > window.innerHeight - 8) top = y - height - margen;
    el.style.left = `${Math.max(8, left)}px`;
    el.style.top = `${Math.max(8, top)}px`;
  }

  function hide() {
    el.style.opacity = '0';
  }

  function destroy() {
    el.remove();
  }

  return { show, hide, destroy };
}

/** Centro de un elemento en coordenadas de ventana (para mostrar el tooltip al enfocar con teclado). */
export function centroDe(node) {
  const r = node.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
