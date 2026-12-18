// Deja los anillos con la orientación que espera d3-geo: si un polígono cubre
// más de media esfera (geoArea > 2π) es porque quedó invertido, y se dan
// vuelta sus anillos. Uso: node scripts/orientar-geojson.mjs <archivo.json>...
import fs from 'node:fs';
import { geoArea } from 'd3';
for (const archivo of process.argv.slice(2)) {
  const geo = JSON.parse(fs.readFileSync(archivo, 'utf8'));
  let corregidos = 0;
  for (const f of geo.features) {
    const g = f.geometry;
    const poligonos = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    for (const anillos of poligonos) {
      if (geoArea({ type: 'Polygon', coordinates: anillos }) > 2 * Math.PI) {
        anillos.forEach(a => a.reverse());
        corregidos += 1;
      }
    }
  }
  if (corregidos) fs.writeFileSync(archivo, JSON.stringify(geo));
  console.log(`${archivo.split('/geojson/')[1] || archivo}: ${corregidos} polígonos dados vuelta`);
}
