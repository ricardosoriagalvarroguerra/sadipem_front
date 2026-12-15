import * as d3 from 'd3';

const SIMBOLOS = {
  circle: d3.symbolCircle,
  square: d3.symbolSquare,
  diamond: d3.symbolDiamond,
  triangle: d3.symbolTriangle,
};

/** Path de d3.symbol para una forma y un área (px²). */
export function pathSimbolo(forma = 'circle', area = 64) {
  return d3.symbol(SIMBOLOS[forma] || d3.symbolCircle, area)();
}
