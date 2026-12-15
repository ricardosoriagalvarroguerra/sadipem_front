import { useState } from 'react';
import useElementSize from '../../hooks/useElementSize';
import useWindowSize from '../../hooks/useWindowSize';
import { FONDO, NAV_GUTTER, ROJO, TOPBAR_HEIGHT } from '../../lib/config';
import DataTable from '../ui/DataTable';
import SlideNav from './SlideNav';
import TopBar from './TopBar';

/**
 * Estructura común de las diapositivas: barra superior, flechas de navegación
 * y una fila con la tarjeta de texto (InfoCard) y la columna de gráficos (ChartColumn).
 *
 * En escritorio la fila ocupa el alto de la ventana menos la barra superior; la
 * tarjeta toma ~1/3 del ancho (320–520 px) y los gráficos el resto. A la derecha
 * queda un margen libre para las flechas fijas, que antes tapaban los gráficos
 * en laptops de 1280 px. En móvil todo va en una columna.
 */
export default function SlidePage({ onBack, onNext, children }) {
  const { isMobile } = useWindowSize();
  return (
    <div style={{ background: FONDO, padding: `${TOPBAR_HEIGHT}px 0 0`, position: 'relative', minHeight: '100vh', boxSizing: 'border-box' }}>
      <TopBar />
      <SlideNav onBack={onBack} onNext={onNext} />
      <main
        style={
          isMobile
            ? { display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '0 0 2rem' }
            : {
              display: 'grid',
              gridTemplateColumns: 'clamp(320px, 33vw, 520px) minmax(0, 1fr)',
              columnGap: 'clamp(24px, 3vw, 64px)',
              width: '100%',
              maxWidth: 1800,
              minHeight: `calc(100vh - ${TOPBAR_HEIGHT}px)`,
              margin: '0 auto',
              padding: `0 ${NAV_GUTTER}px 0 clamp(0px, 1.4vw, 32px)`,
              boxSizing: 'border-box',
            }
        }
      >
        {children}
      </main>
    </div>
  );
}

/**
 * Tarjeta blanca de la izquierda con el título y el texto de la diapositiva.
 * Los textos de adentro usan `em` para escalar con su tamaño de letra.
 */
export function InfoCard({ title, children }) {
  const { isMobile } = useWindowSize();
  return (
    <section
      style={{
        background: '#fff',
        boxShadow: '0 4px 24px #0001',
        marginTop: isMobile ? '1.5rem' : 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        padding: 'clamp(1.5rem, 5vh, 2.5rem) 2rem 2rem',
        boxSizing: 'border-box',
        position: 'relative',
        zIndex: 2,
        minWidth: 0,
        gap: '1.2em',
        // El texto se achica en pantallas bajas para que quepa sin scroll:
        // 100% desde 900 px de alto, ~84% en laptops de 720 px.
        fontSize: isMobile ? '1rem' : 'clamp(0.82rem, calc(1.45vh + 3px), 1rem)',
      }}
    >
      <h2 style={{ color: ROJO, fontWeight: 700, fontSize: '2em', lineHeight: 1.2, margin: '0 0 0.7em 0', padding: 0, width: '100%' }}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Columna de la derecha: controles arriba y un ChartArea que ocupa el resto. */
export function ChartColumn({ children, style }) {
  const { isMobile } = useWindowSize();
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        minWidth: 0,
        padding: isMobile ? '0 1rem' : 'clamp(12px, 3vh, 40px) 0 clamp(12px, 3vh, 32px)',
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/**
 * Espacio para un gráfico que se adapta al lugar disponible: mide su ancho y
 * alto y se los pasa a `children({ width, height })`. El contenido va en
 * posición absoluta para que su tamaño no agrande la fila (y así pueda
 * achicarse al reducir la ventana). En móvil usa un alto fijo. `align="top"`
 * pega el gráfico arriba cuando sobra alto.
 */
export function ChartArea({ children, minHeight = 320, mobileHeight = 460, align = 'center', style }) {
  const { isMobile } = useWindowSize();
  const [ref, size] = useElementSize();
  return (
    <div
      ref={ref}
      style={{
        position: 'relative',
        width: '100%',
        ...(isMobile ? { height: mobileHeight } : { flex: '1 1 0', minHeight }),
        ...style,
      }}
    >
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: align === 'top' ? 'flex-start' : 'center', justifyContent: 'center' }}>
        {size.width > 0 && size.height > 0 && children(size)}
      </div>
    </div>
  );
}

/**
 * Gráfico con una barra de herramientas arriba (leyenda u otros controles a la
 * izquierda) y un botón para ver los mismos datos como tabla. La tabla es la
 * alternativa accesible al gráfico y deja leer cada valor sin pasar el mouse.
 *
 * table: { columns, rows, caption, initialSort } (ver DataTable).
 */
export function ChartPanel({ toolbar, table, children, ...areaProps }) {
  const [vista, setVista] = useState('grafico');
  const verTabla = vista === 'tabla' && table;
  return (
    <>
      {(toolbar || table) && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', minHeight: 32 }}>
          <div style={{ minWidth: 0, flex: '1 1 auto' }}>{!verTabla && toolbar}</div>
          {table && (
            <div className="selector-vista" role="group" aria-label="Ver como">
              <button type="button" aria-pressed={!verTabla} onClick={() => setVista('grafico')}>Gráfico</button>
              <button type="button" aria-pressed={Boolean(verTabla)} onClick={() => setVista('tabla')}>Tabla</button>
            </div>
          )}
        </div>
      )}
      <ChartArea {...areaProps} align={verTabla ? 'top' : areaProps.align}>
        {size => (verTabla
          ? <DataTable {...table} height={size.height} />
          : children(size))}
      </ChartArea>
    </>
  );
}
