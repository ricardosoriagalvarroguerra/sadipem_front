// Precomprime el build (brotli y gzip) para que Caddy sirva los archivos ya
// comprimidos, sin comprimir en cada pedido. Uso: node scripts/precomprimir.mjs [carpeta]
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { promisify } from 'node:util';

const brotli = promisify(brotliCompress);
const gz = promisify(gzip);

const CARPETA = process.argv[2] || 'dist';
const EXTENSIONES = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt', '.map']);
const MINIMO = 1024; // por debajo de 1 KB no vale la pena

async function* archivos(dir) {
  for (const entrada of await readdir(dir, { withFileTypes: true })) {
    const ruta = join(dir, entrada.name);
    if (entrada.isDirectory()) yield* archivos(ruta);
    else if (EXTENSIONES.has(extname(entrada.name))) yield ruta;
  }
}

let original = 0;
let conBrotli = 0;
let cantidad = 0;
const tareas = [];
for await (const ruta of archivos(CARPETA)) {
  if ((await stat(ruta)).size < MINIMO) continue;
  tareas.push((async () => {
    const datos = await readFile(ruta);
    const [br, gzDatos] = await Promise.all([
      brotli(datos, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: datos.length } }),
      gz(datos, { level: 9 }),
    ]);
    await Promise.all([writeFile(`${ruta}.br`, br), writeFile(`${ruta}.gz`, gzDatos)]);
    original += datos.length;
    conBrotli += br.length;
    cantidad += 1;
  })());
}
await Promise.all(tareas);
const mb = n => (n / 1048576).toFixed(1);
console.log(`Precomprimidos ${cantidad} archivos: ${mb(original)} MB → ${mb(conBrotli)} MB con brotli`);
