import { useEffect, useRef } from 'react';
import { FaArrowUp } from 'react-icons/fa';
import useWindowSize from '../../hooks/useWindowSize';
import { ROJO } from '../../lib/config';
import { useSlides } from './slides';

// Tiempo que se deja al scroll suave antes de cambiar de diapositiva.
const NAV_DELAY_MS = 1000;

const buttonStyle = {
  position: 'fixed',
  cursor: 'pointer',
  zIndex: 2000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'none',
  border: 'none',
  padding: 0,
};

/**
 * Flechas fijas para ir a la diapositiva anterior y a la siguiente.
 * `top` y `bottom` son las distancias al borde como [móvil, escritorio].
 */
export default function SlideNav({ onBack, onNext, top = [84, 100], bottom = [20, 100] }) {
  const { isMobile } = useWindowSize();
  const { slides, index, goTo } = useSlides();
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function go(scrollTop, action) {
    if (timer.current) return; // ignora clics repetidos mientras navega
    window.scrollTo({ top: scrollTop, behavior: 'smooth' });
    timer.current = setTimeout(() => {
      timer.current = null;
      action();
    }, NAV_DELAY_MS);
  }

  const pick = ([mobile, desktop]) => (isMobile ? mobile : desktop);
  const right = isMobile ? 12 : 30;
  // En móvil las flechas quedan sobre el contenido: se les da un fondo blanco.
  const fondo = isMobile
    ? { background: 'rgba(255,255,255,0.92)', borderRadius: '50%', padding: 8, boxShadow: '0 2px 8px #0002' }
    : null;
  const iconSize = isMobile ? 26 : 36;

  return (
    <>
      {onBack && (
        <button
          type="button"
          onClick={() => go(0, onBack)}
          style={{ ...buttonStyle, ...fondo, top: pick(top), right }}
          aria-label="Diapositiva anterior"
          title="Diapositiva anterior"
        >
          <FaArrowUp style={{ fontSize: iconSize, color: ROJO }} />
        </button>
      )}
      {!isMobile && index >= 0 && (
        <nav
          aria-label="Diapositivas (también con las flechas ↑ ↓ del teclado)"
          style={{ position: 'fixed', right: right + 13, top: '50%', transform: 'translateY(-50%)', zIndex: 2000 }}
        >
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {slides.map((slide, i) => (
              <li key={slide.path}>
                <button
                  type="button"
                  className="punto-progreso"
                  aria-current={i === index ? 'step' : undefined}
                  aria-label={`${i + 1}. ${slide.titulo}`}
                  title={`${i + 1}. ${slide.titulo}`}
                  onClick={() => goTo(i)}
                />
              </li>
            ))}
          </ol>
          <div
            className="pista-teclado"
            title="También puedes usar las flechas ↑ ↓ del teclado"
            aria-hidden="true"
          >
            <kbd>↑</kbd>
            <kbd>↓</kbd>
          </div>
        </nav>
      )}
      {onNext && (
        <button
          type="button"
          onClick={() => go(document.body.scrollHeight, onNext)}
          style={{ ...buttonStyle, ...fondo, bottom: pick(bottom), right }}
          aria-label="Diapositiva siguiente"
          title="Diapositiva siguiente"
        >
          <FaArrowUp style={{ fontSize: iconSize, color: ROJO, transform: 'rotate(180deg)' }} />
        </button>
      )}
    </>
  );
}
