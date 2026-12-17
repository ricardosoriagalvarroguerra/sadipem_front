import * as d3 from 'd3';
import { useEffect, useMemo, useRef } from 'react';
import { operacionesMercado } from '../../lib/mercado';
import { colorAcreedor, duracion, fmtAnios, fmtM, FORMA_ACREEDOR, ROJO, TINTA } from '../../lib/tema';
import { estilizarEje, grillaHorizontal, grillaVertical, tituloEje } from './ejes';
import { pathSimbolo } from './simbolos';
import { crearTooltip } from './tooltip';

const MARGIN = { top: 34, right: 18, bottom: 44, left: 56 };
const AREA_PUNTO = 70; // px², ~9 px de diámetro
const RADIO_HOVER = 24; // distancia máxima del puntero al punto para el tooltip

// Zona donde se concentran las operaciones de FONPLATA (texto de la diapositiva).
const ZONA_FONPLATA = { plazo: [14, 20], monto: [20, 60] };

/**
 * Dispersión monto (millones USD) vs plazo (años). Cada acreedor tiene un color
 * fijo y, los que van en gris, una forma propia. `colorOverride` pinta de gris
 * a todos menos FONPLATA (vistas Externos/Internos). `resaltado` atenúa al resto.
 * Los puntos por encima de `yMax` no se dibujan; se avisa cuántos son.
 */
export default function ScatterPlot({ datos, width, height, acreedoresMostrar, colorOverride, yMax, resaltado }) {
  const ref = useRef(null);
  const capas = useRef(null);
  const destacarFonplata = Boolean(colorOverride && Object.keys(colorOverride).length > 0);

  const operaciones = useMemo(() => operacionesMercado(datos, acreedoresMostrar), [datos, acreedoresMostrar]);

  // Estructura fija del SVG (se rehace solo si cambia el tamaño).
  useEffect(() => {
    const svg = d3.select(ref.current);
    svg.selectAll('*').remove();
    svg.attr('width', width).attr('height', height);
    const tooltip = crearTooltip();
    capas.current = {
      svg,
      tooltip,
      grilla: svg.append('g'),
      zona: svg.append('g'),
      ejeX: svg.append('g').attr('transform', `translate(0,${height - MARGIN.bottom + 8})`),
      ejeY: svg.append('g').attr('transform', `translate(${MARGIN.left - 8},0)`),
      puntos: svg.append('g'),
      aviso: svg.append('text').attr('x', width - MARGIN.right).attr('y', 12).attr('text-anchor', 'end')
        .attr('fill', TINTA.secundaria).attr('font-size', 11),
      hit: svg.append('rect').attr('x', MARGIN.left).attr('y', MARGIN.top)
        .attr('width', width - MARGIN.left - MARGIN.right).attr('height', height - MARGIN.top - MARGIN.bottom)
        .attr('fill', 'transparent'),
    };
    tituloEje(svg, 'Plazo del préstamo (años)', { x: (MARGIN.left + width - MARGIN.right) / 2, y: height - 6 });
    tituloEje(svg, 'Monto (millones USD)', { x: MARGIN.left - 50, y: 12, anchor: 'start' });
    return () => {
      tooltip.destroy();
      capas.current = null;
    };
  }, [width, height]);

  // Datos, escalas, transiciones y hover.
  useEffect(() => {
    const c = capas.current;
    if (!c) return;
    const t = d3.transition().duration(duracion(450)).ease(d3.easeCubicOut);
    const x = d3.scaleLinear()
      .domain(d3.extent(operaciones, d => d.plazo).map((v, i) => v ?? (i ? 30 : 0))).nice()
      .range([MARGIN.left, width - MARGIN.right]);
    const y = d3.scaleLinear()
      .domain([0, (typeof yMax === 'number' ? yMax : d3.max(operaciones, d => d.millones)) || 1]).nice()
      .range([height - MARGIN.bottom, MARGIN.top]);
    const tope = y.domain()[1];
    const visibles = operaciones.filter(d => d.millones <= tope);
    const fuera = operaciones.length - visibles.length;

    grillaHorizontal(c.grilla, y, y.ticks(5), MARGIN.left, width - MARGIN.right);
    grillaVertical(c.grilla, x, x.ticks(6), MARGIN.top, height - MARGIN.bottom);
    c.ejeX.transition(t).call(d3.axisBottom(x).ticks(6).tickSize(0)).on('end', function fin() { estilizarEje(d3.select(this)); });
    c.ejeY.transition(t).call(d3.axisLeft(y).ticks(5).tickSize(0).tickFormat(d => fmtM(d, 0))).on('end', function fin() { estilizarEje(d3.select(this)); });
    estilizarEje(c.ejeX);
    estilizarEje(c.ejeY);
    c.aviso.text(fuera > 0 ? `▲ ${fuera} operaciones sobre ${fmtM(tope, 0)} (sube el máximo del eje)` : '');
    // En pantallas angostas el aviso completo no entra: se usa la versión corta.
    if (fuera > 0 && c.aviso.node().getComputedTextLength() > width - MARGIN.right - 4) {
      c.aviso.text(`▲ ${fuera} sobre ${fmtM(tope, 0)}`);
    }

    // Zona típica de FONPLATA, solo si FONPLATA está visible.
    const conZona = acreedoresMostrar.includes('FONPLATA') && tope >= ZONA_FONPLATA.monto[0];
    const zona = c.zona.selectAll('g').data(conZona ? [ZONA_FONPLATA] : []).join(enter => {
      const g = enter.append('g').attr('opacity', 0);
      g.append('rect').attr('fill', ROJO).attr('fill-opacity', 0.06).attr('rx', 6);
      g.append('text').attr('fill', TINTA.secundaria).attr('font-size', 11).text('Zona típica FONPLATA');
      return g;
    });
    zona.transition(t).attr('opacity', 1);
    zona.select('rect')
      .attr('x', z => x(z.plazo[0])).attr('width', z => x(z.plazo[1]) - x(z.plazo[0]))
      .attr('y', z => y(Math.min(z.monto[1], tope))).attr('height', z => y(z.monto[0]) - y(Math.min(z.monto[1], tope)));
    zona.select('text').attr('x', z => x(z.plazo[0]) + 6).attr('y', z => y(Math.min(z.monto[1], tope)) + 14);

    const color = d => colorOverride?.[d.acreedor] || colorAcreedor(d.acreedor);
    const opacidad = d => (destacarFonplata && d.acreedor !== 'FONPLATA' ? 0.45 : 0.85);
    // FONPLATA arriba de todo para que no quede tapado.
    const ordenados = [...visibles].sort((a, b) => (a.acreedor === 'FONPLATA') - (b.acreedor === 'FONPLATA'));

    const puntos = c.puntos.selectAll('path')
      .data(ordenados, d => d.id)
      .join(
        enter => enter.append('path')
          .attr('transform', d => `translate(${x(d.plazo)},${y(d.millones)})`)
          .attr('opacity', 0),
        update => update,
        exit => exit.transition(t).attr('opacity', 0).remove(),
      )
      .attr('d', d => pathSimbolo(FORMA_ACREEDOR[d.acreedor], AREA_PUNTO))
      .attr('fill', color)
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.2);
    puntos.order();
    puntos.transition(t)
      .attr('transform', d => `translate(${x(d.plazo)},${y(d.millones)})`)
      .attr('opacity', d => (resaltado && d.acreedor !== resaltado ? 0.12 : opacidad(d)));

    // Hover: el punto más cercano dentro de 24 px (no hace falta apuntar justo).
    const delaunay = d3.Delaunay.from(ordenados, d => x(d.plazo), d => y(d.millones));
    let activo = null;
    function limpiar() {
      if (!activo) return;
      d3.select(activo).attr('stroke', '#fff').attr('stroke-width', 1.2).attr('d', d => pathSimbolo(FORMA_ACREEDOR[d.acreedor], AREA_PUNTO));
      activo = null;
      puntos.attr('opacity', d => (resaltado && d.acreedor !== resaltado ? 0.12 : opacidad(d)));
    }
    c.hit
      .on('pointermove', event => {
        const [mx, my] = d3.pointer(event);
        const i = ordenados.length ? delaunay.find(mx, my) : -1;
        const d = ordenados[i];
        if (!d || Math.hypot(x(d.plazo) - mx, y(d.millones) - my) > RADIO_HOVER) {
          limpiar();
          c.tooltip.hide();
          return;
        }
        const nodo = puntos.filter(p => p === d).node();
        if (nodo !== activo) {
          limpiar();
          activo = nodo;
          d3.select(nodo).raise().attr('stroke', TINTA.primaria).attr('stroke-width', 1.5).attr('d', pathSimbolo(FORMA_ACREEDOR[d.acreedor], AREA_PUNTO * 2.2));
          puntos.attr('opacity', p => (p.acreedor === d.acreedor ? opacidad(p) : 0.12));
          d3.select(nodo).attr('opacity', 1);
        }
        c.tooltip.show({
          x: event.clientX,
          y: event.clientY,
          titulo: d.ente || 'Operación',
          subtitulo: d.acreedor,
          filas: [
            { color: color(d), forma: FORMA_ACREEDOR[d.acreedor], valor: `${fmtM(d.millones, 2)} USD`, etiqueta: 'Monto' },
            { valor: fmtAnios(Math.round(d.plazo)), etiqueta: 'Plazo' },
            ...(d.year ? [{ valor: String(d.year), etiqueta: 'Año de contratación' }] : []),
          ],
        });
      })
      .on('pointerleave', () => {
        limpiar();
        c.tooltip.hide();
      });
  }, [operaciones, width, height, yMax, colorOverride, destacarFonplata, acreedoresMostrar, resaltado]);

  return (
    <svg
      ref={ref}
      width={width}
      height={height}
      role="img"
      aria-label={`Dispersión de ${operaciones.length} operaciones por monto y plazo. La tabla tiene el detalle.`}
      style={{ display: 'block', flex: 'none' }}
    />
  );
}
