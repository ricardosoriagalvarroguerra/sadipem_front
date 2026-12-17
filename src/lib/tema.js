// Tema de los gráficos. Los colores de identidad se validaron con el validador
// de paletas (OKLab, protanopia/deuteranopia, todos los pares): rojo, azul,
// aqua y amarillo se distinguen entre sí también con daltonismo. Más de cuatro
// colores no pasan en mapas y dispersiones, así que el resto va en gris "Otros"
// (en la dispersión, además, con una forma distinta por acreedor).

export const TINTA = {
  primaria: '#191919',
  secundaria: '#666666',
};

export const SUPERFICIE = '#ffffff';
export const GRILLA = '#e7e7e7';
export const EJE = '#c2c2c2';
export const SIN_DATO = '#ececec';

export const ROJO = '#c1121f';
export const AZUL = '#257de0';
export const AQUA = '#00b894';
export const AMARILLO = '#f2a600';
export const GRIS_OTROS = '#a3a3a3';
export const GRIS_CONTEXTO = '#b9b9b9';

// Color fijo por acreedor (el mismo en todas las diapositivas).
export const COLOR_ACREEDOR = {
  FONPLATA: ROJO,
  BID: AZUL,
  CAF: AQUA,
  Caixa: AMARILLO,
};

// Forma por acreedor en las dispersiones: los grises se distinguen por forma.
export const FORMA_ACREEDOR = {
  FONPLATA: 'circle',
  BID: 'circle',
  CAF: 'circle',
  Caixa: 'circle',
  BIRF: 'square',
  NDB: 'diamond',
  BNDS: 'triangle',
};

export const colorAcreedor = nombreCorto => COLOR_ACREEDOR[nombreCorto] || GRIS_OTROS;

// Colores para categorías sin color propio (sectores): los tres primeros de la
// paleta validada; el resto se agrupa en "Otros".
export const CATEGORICAS = [AZUL, AQUA, AMARILLO];

// Rampa secuencial de un solo tono (rojo institucional), de claro a oscuro.
export const RAMPA_ROJA = ['#fde4e1', '#f6aca3', '#e8665a', '#c1121f', '#7f0a12'];

// Externo/Interno (diapositiva Brasil).
export const COLOR_CLASIFICACION = { Externo: ROJO, Interno: '#9a9a9a' };

/** Duración de las animaciones: 0 si el sistema pide movimiento reducido. */
export function duracion(ms = 600) {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
}

// Formatos numéricos cacheados. useGrouping 'always' pone el separador de miles
// también en cifras de 4 dígitos: en es-ES por defecto sale "4394" junto a
// "28.621" en el mismo eje.
const formatos = new Map();

/** Número en español con separador de miles siempre: 4394,5 → "4.394,5". */
export function fmtNum(valor, maxDecimales = 1, minDecimales = 0) {
  const clave = `${maxDecimales}-${minDecimales}`;
  if (!formatos.has(clave)) {
    formatos.set(clave, new Intl.NumberFormat('es-ES', { maximumFractionDigits: maxDecimales, minimumFractionDigits: minDecimales, useGrouping: 'always' }));
  }
  return formatos.get(clave).format(valor);
}

/** Formato compacto en millones: 1234.5 → "1.234,5 M". */
export function fmtM(millones, decimales = 1) {
  return `${fmtNum(millones, decimales)} M`;
}

/** USD → "12,3 M USD". */
export function fmtUsdM(usd, decimales = 1) {
  return `${fmtM(usd / 1e6, decimales)} USD`;
}

export const fmtPct = (v, decimales = 1) => `${fmtNum(v, decimales, decimales)}%`;

/** Plazo en años, con singular: 1 → "1 año", 2,5 → "2,5 años", 0,02 → "< 0,1 años". */
export function fmtAnios(v) {
  const texto = fmtNum(v, 1);
  if (v > 0 && texto === '0') return '< 0,1 años';
  return `${texto} ${texto === '1' ? 'año' : 'años'}`;
}
