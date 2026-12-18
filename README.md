# SADIPEM Brasil · front

Presentación interactiva y explorador de las operaciones de crédito de estados
y municipios de Brasil (SADIPEM). React 18 + Vite + D3. Los datos vienen de
`sadipem_back` (FastAPI); su URL se toma de `VITE_API_URL` (ver `.env`).

## Desarrollo

```bash
npm ci
npm run dev
```

`npm run lint` revisa el código y `npm run build` genera `dist/`.

## Producción (Railway)

`railway.json` indica a Railway que construya con el `Dockerfile`:

1. Etapa Node: `npm ci`, `npm run build` y `scripts/precomprimir.mjs`, que deja
   junto a cada archivo su versión `.br` y `.gz`.
2. Etapa Caddy (servidor estático escrito en Go) con `deploy/Caddyfile`:
   - `/assets/*` (nombres con hash): caché de un año, `immutable`.
   - `/geojson/*`: caché de un día.
   - `index.html` y el resto: `no-cache` (se revalida con ETag).
   - Archivos servidos ya comprimidos (brotli o gzip) y rutas de la app
     resueltas a `index.html`.
   - `/health` responde 200; Railway lo usa para pasar el tráfico al
     contenedor nuevo solo cuando está listo.

Si el servicio de Railway define la variable `VITE_API_URL`, se usa en el build;
si no, la del `.env`.

Para probar la imagen en local:

```bash
docker build -t sadipem-front .
```

```bash
docker run --rm -e PORT=8080 -p 8080:8080 sadipem-front
```

## Mapas (public/geojson)

Los GeoJSON se simplificaron con [mapshaper](https://github.com/mbloch/mapshaper)
conservando la topología (sin huecos entre polígonos vecinos) y solo los campos
que usa la app. A la escala en que se dibujan, la diferencia no se ve, y el mapa
de estados pasó de 5,6 MB a 0,4 MB. Para regenerarlos desde los originales:

```bash
npx mapshaper@0.6 -i br_states.json id-field=SIGLA_ID -filter-fields Estado,SIGLA_ID -simplify interval=1000 keep-shapes -o public/geojson/Estados/br_states.json format=geojson precision=0.001 id-field=SIGLA_ID
```

```bash
npx mapshaper@0.6 -i geojs-XX-mun.json -filter-fields id,name -simplify resolution=2400x2400 keep-shapes -o <destino> format=geojson precision=0.0001
```

mapshaper escribe los anillos en el sentido contrario al que espera d3-geo (que
los dibujaría como "todo el mundo menos el polígono"); después hay que pasar:

```bash
node scripts/orientar-geojson.mjs public/geojson/Estados/br_states.json
```
