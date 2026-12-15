import { GRIS } from '../../lib/config';

const messageStyle = { color: GRIS, fontSize: 16, padding: '2rem 0', textAlign: 'center', width: '100%' };

/**
 * Muestra "Cargando…" o un error en lugar del gráfico. Antes, si el backend
 * fallaba, las páginas quedaban con los gráficos vacíos y sin ningún aviso.
 */
export default function DataStatus({ loading, error, children }) {
  if (error) {
    return (
      <div role="alert" style={messageStyle}>
        No se pudieron cargar los datos. Intenta recargar la página en unos minutos.
      </div>
    );
  }
  if (loading) {
    return (
      <div role="status" style={messageStyle}>
        Cargando datos…
      </div>
    );
  }
  return children;
}
