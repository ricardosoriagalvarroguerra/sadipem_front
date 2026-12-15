import fonpilogo from '../../assets/fonpilogo.png';
import { EXPLORAR_DATOS_URL, ROJO, TOPBAR_HEIGHT } from '../../lib/config';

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
  padding: '0.5rem 3.5rem 0.5rem 2.5rem',
  minHeight: TOPBAR_HEIGHT,
};

const linkStyle = {
  color: ROJO,
  fontWeight: 400,
  fontSize: '1.13rem',
  textDecoration: 'none',
  padding: 0,
  background: 'none',
  border: 'none',
  outline: 'none',
  cursor: 'pointer',
  letterSpacing: '0.01em',
  whiteSpace: 'nowrap',
};

/** Barra superior fija con el logo y el enlace a la app de exploración de datos. */
export default function TopBar() {
  return (
    <header style={barStyle}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <img src={fonpilogo} alt="FONPLATA" style={{ height: 48, marginRight: 12 }} />
      </div>
      <a href={EXPLORAR_DATOS_URL} target="_blank" rel="noopener noreferrer" style={linkStyle}>
        Explorar Datos
      </a>
    </header>
  );
}
