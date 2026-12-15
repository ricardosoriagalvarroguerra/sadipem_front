import useWindowSize from '../../hooks/useWindowSize';
import { FONDO, ROJO, TOPBAR_HEIGHT } from '../../lib/config';
import SlideNav from './SlideNav';
import TopBar from './TopBar';

/**
 * Estructura común de las diapositivas: barra superior, flechas de navegación
 * y una fila con la tarjeta de texto (InfoCard) y la columna de gráficos (ChartColumn).
 */
export default function SlidePage({ onBack, onNext, navTop, navBottom, children }) {
  const { isMobile } = useWindowSize();
  return (
    <div style={{ background: FONDO, padding: '0', position: 'relative' }}>
      <TopBar />
      <div style={{ paddingTop: 12 }} />
      <SlideNav onBack={onBack} onNext={onNext} top={navTop} bottom={navBottom} />
      <main
        style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          gap: isMobile ? '1.5rem' : '2.5rem',
          alignItems: 'stretch',
          maxWidth: 1400,
          margin: '0 auto',
          padding: '0',
          flexWrap: 'wrap',
          height: isMobile ? 'auto' : `calc(100vh - ${TOPBAR_HEIGHT}px)`,
        }}
      >
        {children}
      </main>
    </div>
  );
}

/** Tarjeta blanca de la izquierda con el título y el texto de la diapositiva. */
export function InfoCard({ title, children }) {
  const { isMobile } = useWindowSize();
  return (
    <section
      style={{
        flex: 1,
        minWidth: isMobile ? '100%' : 320,
        maxWidth: isMobile ? '100%' : 480,
        background: '#fff',
        borderRadius: 0,
        boxShadow: '0 4px 24px #0001',
        border: 'none',
        marginLeft: 0,
        marginTop: isMobile ? '1.5rem' : '3.7rem',
        marginBottom: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        padding: '2.5rem 2rem 2rem 2rem',
        boxSizing: 'border-box',
        height: isMobile ? 'auto' : '100%',
        minHeight: isMobile ? 'auto' : '100%',
        position: 'relative',
        zIndex: 2,
        width: '100%',
        gap: '1.2rem',
        justifyContent: 'flex-start',
      }}
    >
      <h2 style={{ color: ROJO, fontWeight: 700, fontSize: '2rem', margin: '0 0 0.7rem 0', padding: 0, width: '100%' }}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/**
 * Columna de la derecha para los gráficos. `marginTop` va como [móvil, escritorio];
 * `marginLeft` solo se aplica en escritorio.
 */
export function ChartColumn({ marginTop, marginLeft = 0, style, children }) {
  const { isMobile } = useWindowSize();
  return (
    <div
      style={{
        flex: 1,
        minWidth: isMobile ? '100%' : 300,
        maxWidth: isMobile ? '100%' : 700,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        marginLeft: isMobile ? 0 : marginLeft,
        paddingTop: 0,
        paddingLeft: 0,
        marginTop: isMobile ? marginTop[0] : marginTop[1],
        ...style,
      }}
    >
      {children}
    </div>
  );
}
