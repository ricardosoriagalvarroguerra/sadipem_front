import { Link, NavLink, useLocation } from 'react-router-dom';
import { TOPBAR_HEIGHT } from '../../lib/config';
import { precargarExplorador } from '../../lib/precarga';

const barStyle = {
  width: '100%',
  boxSizing: 'border-box',
  position: 'fixed',
  top: 0,
  left: 0,
  zIndex: 20,
  background: '#fff',
  borderBottom: '1px solid #ececef',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 16,
  padding: '0 clamp(1rem, 3.5vw, 3.5rem) 0 clamp(1rem, 2.5vw, 2.5rem)',
  height: TOPBAR_HEIGHT,
};

// "Presentación" queda activo en cualquiera de las diapositivas.
const RUTAS_PRESENTACION = ['/brasil', '/financiador-montos', '/regiones-financiador', '/descripcion-mercado', '/clusters', '/oportunidades'];

const claseEnlace = activo => `enlace-nav${activo ? ' activo' : ''}`;

/**
 * Barra superior fija: el nombre de la app (vuelve al inicio) y los enlaces a
 * la presentación y al explorador. Los enlaces van en gris y solo el activo en
 * rojo, así el color marca dónde se está.
 */
export default function TopBar() {
  const { pathname } = useLocation();
  return (
    <header style={barStyle}>
      <Link to="/" className="marca-app">
        Contexto estratégico <span>SADIPEM Brasil</span>
      </Link>
      <nav aria-label="Secciones" style={{ display: 'flex', alignItems: 'stretch', gap: 'clamp(16px, 2.5vw, 32px)', height: '100%' }}>
        <NavLink to="/brasil" className={() => claseEnlace(RUTAS_PRESENTACION.includes(pathname))}>
          Presentación
        </NavLink>
        <NavLink
          to="/explorar"
          className={({ isActive }) => claseEnlace(isActive)}
          onMouseEnter={precargarExplorador}
          onFocus={precargarExplorador}
          onTouchStart={precargarExplorador}
        >
          Explorar datos
        </NavLink>
      </nav>
    </header>
  );
}
