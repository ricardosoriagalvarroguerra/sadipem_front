// Nombres de acreedores tal como llegan del backend y su forma corta.
// El orden importa: se devuelve la primera clave contenida en el nombre.
const ALIAS = [
  ['CAIXA', 'Caixa'],
  ['CAIXA ECONOMICA FEDERAL', 'Caixa'],
  ['BANCO NACIONAL DE DESENVOLVIMENTO ECONÔMICO E SOCIAL', 'BNDS'],
  ['BANCO NACIONAL DE DESENVOLVIMENTO ECONOMICO E SOCIAL', 'BNDS'],
  ['BNDS', 'BNDS'],
  ['FONPLATA', 'FONPLATA'],
  ['BANCO INTERAMERICANO DE DESENVOLVIMENTO', 'BID'],
  ['BID', 'BID'],
  ['NEW DEVELOPMENT BANK', 'NDB'],
  ['NDB', 'NDB'],
  ['CAF', 'CAF'],
  ['BIRF', 'BIRF'],
];

/** Forma corta del acreedor ("Caixa", "BID"...) o null si no es uno de los seguidos. */
export function normalizaAcreedor(nombre) {
  if (!nombre) return null;
  const upper = nombre.trim().toUpperCase();
  const match = ALIAS.find(([clave]) => upper.includes(clave));
  return match ? match[1] : null;
}

const NOMBRES_CORTOS = {
  'Banco Nacional de Desenvolvimento Econômico e Social': 'BNDS',
  'New Development Bank': 'NDB',
  'Banco do Brasil S/A': 'BDB',
};

/** Nombre corto para leyendas de financiadores; deja los demás nombres igual. */
export function nombreFinanciadorCorto(nombre) {
  if (!nombre) return '';
  return NOMBRES_CORTOS[nombre] || nombre;
}

// Color fijo por financiador (mapas y dispersión).
export const COLOR_FINANCIADOR = {
  Fonplata: '#c1121f',
  FONPLATA: '#c1121f',
  Caixa: '#ffb703',
  BID: '#003049',
  BIRF: '#0466c8',
  CAF: '#008000',
  BNDS: '#ff7d00',
  NDB: '#a020f0',
  BDB: '#fb8500',
};

// Grupos de acreedores que muestran las páginas.
export const ACREEDORES = {
  exteriores: ['FONPLATA', 'BID', 'NDB', 'CAF', 'BIRF'],
  internos: ['FONPLATA', 'Caixa', 'BNDS'],
  todos: ['Caixa', 'FONPLATA', 'BNDS', 'BID', 'NDB', 'CAF', 'BIRF'],
};
