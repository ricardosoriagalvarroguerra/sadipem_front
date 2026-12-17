import { Link, NavLink, useLocation } from 'react-router-dom';
import fonpilogo from '../../assets/fonpilogo.png';
import { ROJO, TOPBAR_HEIGHT } from '../../lib/config';
import { precargarExplorador } from '../../lib/precarga';

const barStyle = {
  width: '100%',
  boxSizing: 'border-box',
  position: 'fixed',
  top: 0,
  left: 0,
  zIndex: 20,
  background: '#fff',
  boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 16,
  padding: '0.5rem clamp(1rem, 3.5vw, 3.5rem) 0.5rem clamp(1rem, 2.5vw, 2.5rem)',
  minHeight: TOPBAR_HEIGHT,
};

const linkStyle = ({ isActive }) => ({
  color: ROJO,
  fontWeight: isActive ? 600 : 400,
  fontSize: '1.05rem',
  textDecoration: 'none',
  letterSpacing: '0.01em',
  whiteSpace: 'nowrap',
  padding: '6px 2px',
  borderBottom: `2px solid ${isActive ? ROJO : 'transparent'}`,
});

// "Presentación" queda activo en cualquiera de las diapositivas.
const RUTAS_PRESENTACION = ['/brasil', '/financiador-montos', '/regiones-financiador', '/descripcion-mercado', '/clusters', '/oportunidades'];

/** Barra superior fija: logo (vuelve al inicio) y enlaces a la presentación y al explorador. */
export default function TopBar() {
  const { pathname } = useLocation();
  return (
    <header style={barStyle}>
      <Link to="/" aria-label="Inicio" style={{ display: 'flex', alignItems: 'center' }}>
        <img src={fonpilogo} alt="FONPLATA" style={{ height: 48, marginRight: 12 }} />
      </Link>
      <nav aria-label="Secciones" style={{ display: 'flex', alignItems: 'center', gap: 'clamp(12px, 2.5vw, 32px)' }}>
        <NavLink to="/brasil" style={() => linkStyle({ isActive: RUTAS_PRESENTACION.includes(pathname) })}>
          Presentación
        </NavLink>
        <NavLink
          to="/explorar"
          style={linkStyle}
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
