import { normalizaAcreedor } from './acreedores';
import { getYear } from './format';

/** Operaciones con garantía soberana de los acreedores indicados. */
export function operacionesMercado(datos, acreedores) {
  return datos
    .filter(d => d.garantia_soberana === 'Si' && d.tiempo_prestamo != null)
    .map(d => ({
      id: d.id,
      ente: d.ente,
      acreedor: normalizaAcreedor(d.nombre_acreedor),
      millones: (d.valor_usd || 0) / 1e6,
      plazo: d.tiempo_prestamo,
      year: getYear(d.fecha_contratacion),
    }))
    .filter(d => acreedores.includes(d.acreedor) && d.millones > 0);
}

