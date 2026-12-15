import * as d3 from 'd3';

const cache = new Map();

/**
 * Carga un GeoJSON de /public una sola vez por sesión. br_states.json pesa
 * 5,6 MB: antes se descargaba y parseaba de nuevo en cada cambio de modo o
 * tamaño del mapa.
 */
export function loadGeoJson(url) {
  if (!cache.has(url)) {
    const promise = d3.json(url).catch(err => {
      cache.delete(url);
      throw err;
    });
    cache.set(url, promise);
  }
  return cache.get(url);
}

// GeoJSON de municipios por sigla de estado (fuente: tbrugz/geodata-br).
export const RUTAS_MUNICIPIOS = {
  // Norte
  AC: '/geojson/Norte/Acre/geojs-12-mun.json',
  AP: '/geojson/Norte/Amapa/geojs-16-mun.json',
  AM: '/geojson/Norte/Amazonas/geojs-13-mun.json',
  PA: '/geojson/Norte/Para/geojs-15-mun.json',
  RO: '/geojson/Norte/Rondonia/geojs-11-mun.json',
  RR: '/geojson/Norte/Roraima/geojs-14-mun.json',
  TO: '/geojson/Norte/Tocantins/geojs-17-mun.json',
  // Nordeste
  AL: '/geojson/Nordeste/Alagoas/geojs-27-mun.json',
  BA: '/geojson/Nordeste/Bahia/geojs-29-mun.json',
  CE: '/geojson/Nordeste/Ceara/geojs-23-mun.json',
  MA: '/geojson/Nordeste/Maranhao/geojs-21-mun.json',
  PB: '/geojson/Nordeste/Paraiba/geojs-25-mun.json',
  PE: '/geojson/Nordeste/Pernambuco/geojs-26-mun.json',
  PI: '/geojson/Nordeste/Piaui/geojs-22-mun.json',
  RN: '/geojson/Nordeste/Rio Grande do Norte/geojs-24-mun.json',
  SE: '/geojson/Nordeste/Sergipe/geojs-28-mun.json',
  // Centro-Oeste
  DF: '/geojson/Centro-Oeste/DF/geojs-53-mun.json',
  GO: '/geojson/Centro-Oeste/Goias/geojs-52-mun.json',
  MT: '/geojson/Centro-Oeste/Mato Grosso/geojs-51-mun.json',
  MS: '/geojson/Centro-Oeste/Mato Grosso do Sul/geojs-50-mun.json',
  // Sudeste
  ES: '/geojson/Sudeste/Espiritu Santo/geojs-32-mun.json',
  MG: '/geojson/Sudeste/Mina Gerais/geojs-31-mun.json',
  RJ: '/geojson/Sudeste/Rio de Janeiro/geojs-33-mun.json',
  SP: '/geojson/Sudeste/Sao Paulo/geojs-35-mun.json',
  // Sul
  PR: '/geojson/Sul/Parana/geojs-41-mun.json',
  RS: '/geojson/Sul/Rio Grande do Sul/geojs-43-mun.json',
  SC: '/geojson/Sul/Santa Catarina/geojs-42-mun.json',
};
