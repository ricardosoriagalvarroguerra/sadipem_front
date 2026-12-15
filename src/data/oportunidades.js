// Municipios con mejores calificaciones por criterios invariables y CAPAG "A",
// y el detalle de sus operaciones (análisis fijo; no viene de la API).
export const MUNICIPIOS = [
  { nombre: 'Abreu e Lima', poblacion: '100.698', region: 'Nordeste', endeudamiento: 74 },
  { nombre: 'Piraquara', poblacion: '116.852', region: 'Sul', endeudamiento: 87 },
  { nombre: 'Vilhena', poblacion: '104.517', region: 'Norte', endeudamiento: 111 },
  { nombre: 'Conselheiro Lafaiete', poblacion: '130.584', region: 'Sudeste', endeudamiento: 123 },
  { nombre: 'Jataí', poblacion: '103.221', region: 'Centro-Oeste', endeudamiento: 152 },
  { nombre: 'Barcarena', poblacion: '129.333', region: 'Norte', endeudamiento: 191 },
  { nombre: 'Itaquaquecetuba', poblacion: '379.082', region: 'Sudeste', endeudamiento: 196 },
  { nombre: 'Valinhos', poblacion: '133.169', region: 'Sudeste', endeudamiento: 217 },
  { nombre: 'Ponta Grossa', poblacion: '358.838', region: 'Sul', endeudamiento: 240 },
  { nombre: 'Chapecó', poblacion: '227.587', region: 'Sul', endeudamiento: 290 },
  { nombre: 'Marabá', poblacion: '287.664', region: 'Norte', endeudamiento: 320 },
  { nombre: 'Dourados', poblacion: '227.990', region: 'Centro-Oeste', endeudamiento: 359 },
  { nombre: 'Cubatão', poblacion: '132.521', region: 'Sudeste', endeudamiento: 477 },
  { nombre: 'São Gonçalo', poblacion: '1.098.357', region: 'Sudeste', endeudamiento: 485 },
  { nombre: 'Serra', poblacion: '536.765', region: 'Sudeste', endeudamiento: 511 },
  { nombre: 'Paulínia', poblacion: '114.508', region: 'Sudeste', endeudamiento: 583 },
  { nombre: 'São Luís', poblacion: '1.115.932', region: 'Nordeste', endeudamiento: 1284 },
];

// Top financiadores y sectores por municipio (montos en USD). null = sin registros.
export const DETALLES = {
  'Abreu e Lima': {
    financiadores: null,
    sectores: null,
    ticket: null,
  },
  'Piraquara': {
    financiadores: [
      { nombre: 'Caixa', monto: 23279100 },
      { nombre: 'Agência de Fomento do Paraná S/A', monto: 15677640 },
      { nombre: 'Banco do Brasil S/A', monto: 6102150 },
      { nombre: 'Banco Regional de Desenvolvimento do Extremo Sul', monto: 992211 },
    ],
    sectores: [
      { nombre: 'Transport policy, planning and administration', monto: 29329010 },
      { nombre: 'Urban development', monto: 9923447 },
      { nombre: 'Other', monto: 4704849 },
      { nombre: 'Social protection and welfare services policy', monto: 1101579 },
    ],
    ticket: 2878194,
  },
  'Vilhena': {
    financiadores: [
      { nombre: 'Caixa', monto: 23117240 },
    ],
    sectores: [
      { nombre: 'Transport policy, planning and administration', monto: 18160560 },
      { nombre: 'Urban development', monto: 4956679 },
    ],
    ticket: 7705748,
  },
  'Conselheiro Lafaiete': {
    financiadores: null,
    sectores: null,
    ticket: null,
  },
  'Jataí': {
    financiadores: [
      { nombre: 'Caixa', monto: 11493064 },
    ],
    sectores: [
      { nombre: 'Formal sector financial intermediaries', monto: 11493064 },
    ],
    ticket: 11493064,
  },
  'Barcarena': {
    financiadores: null,
    sectores: null,
    ticket: null,
  },
  'Itaquaquecetuba': {
    financiadores: [
      { nombre: 'Caixa', monto: 3582440 },
    ],
    sectores: [
      { nombre: 'Urban development', monto: 3582440 },
    ],
    ticket: 3582440,
  },
  'Valinhos': {
    financiadores: [
      { nombre: 'Agência de Fomento do Estado de São Paulo', monto: 14112067 },
      { nombre: 'Caixa', monto: 456541 },
      { nombre: 'Banco do Brasil S/A', monto: 3727426 },
    ],
    sectores: [
      { nombre: 'Transport policy, planning and administration', monto: 8940545 },
      { nombre: 'Water supply - large systems', monto: 5171522 },
      { nombre: 'Urban development', monto: 3727426 },
    ],
    ticket: 7056034,
  },
  'Ponta Grossa': {
    financiadores: [
      { nombre: 'Caixa', monto: 28003148 },
      { nombre: 'Banco do Brasil S/A', monto: 3778888 },
      { nombre: 'Banco Regional de Desenvolvimento do Extremo Sul', monto: 2280734 },
      { nombre: 'Agência de Fomento do Paraná S/A', monto: 5660470 },
    ],
    sectores: [
      { nombre: 'Transport policy, planning and administration', monto: 19097850 },
      { nombre: 'Urban development', monto: 13231478 },
      { nombre: 'Water supply - large systems', monto: 5660470 },
      { nombre: 'Other', monto: 1021442 },
    ],
    ticket: 6557257,
  },
  'Chapecó': {
    financiadores: [
      { nombre: 'Agência de Fomento do Estado de Santa Catarina S.A.', monto: 2080673 },
    ],
    sectores: [
      { nombre: 'Transport policy, planning and administration', monto: 2080673 },
    ],
    ticket: 2080673,
  },
  'Marabá': {
    financiadores: [
      { nombre: 'Caixa', monto: 26516000 },
      { nombre: 'Banco do Brasil S/A', monto: 169600 },
    ],
    sectores: [
      { nombre: 'Other', monto: 26516000 },
      { nombre: 'Urban development', monto: 169600 },
    ],
    ticket: 13350800,
  },
  'Dourados': {
    financiadores: [
      { nombre: 'FONPLATA', monto: 8136200 },
    ],
    sectores: [
      { nombre: 'Other', monto: 8136200 },
    ],
    ticket: 8136200,
  },
  'Cubatão': {
    financiadores: [
      { nombre: 'Caixa', monto: 1977387 },
    ],
    sectores: [
      { nombre: 'Urban development', monto: 1977387 },
    ],
    ticket: 1977387,
  },
  'São Gonçalo': {
    financiadores: [
      { nombre: 'Caixa', monto: 73555720 },
    ],
    sectores: [
      { nombre: 'Formal sector financial intermediaries', monto: 73555720 },
    ],
    ticket: 73555720,
  },
  'Serra': {
    financiadores: [
      { nombre: 'Caixa', monto: 3768817 },
    ],
    sectores: [
      { nombre: 'Urban development', monto: 3768817 },
    ],
    ticket: 3768817,
  },
  'Paulínia': {
    financiadores: null,
    sectores: null,
    ticket: null,
  },
  'São Luís': {
    financiadores: [
      { nombre: 'Caixa', monto: 7471630 },
      { nombre: 'Banco do Brasil S/A', monto: 8271630 },
    ],
    sectores: [
      { nombre: 'Other', monto: 15743260 },
    ],
    ticket: 15743260,
  },
};