import { useEffect, useRef } from 'react';
import { FiArrowUp } from 'react-icons/fi';
import useWindowSize from '../../hooks/useWindowSize';
import { useSlides } from './slides';

// Tiempo que se deja al scroll suave antes de cambiar de diapositiva.
const NAV_DELAY_MS = 1000;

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
  const right = isMobile ? 12 : 28;

  return (
    <>
      {onBack && (
        <button
          type="button"
          onClick={() => go(0, onBack)}
          className="flecha-slide"
          style={{ top: pick(top), right }}
          aria-label="Diapositiva anterior"
          title="Diapositiva anterior"
        >
          <FiArrowUp size={20} aria-hidden="true" />
        </button>
      )}
      {!isMobile && index >= 0 && (
        <nav
          aria-label="Diapositivas (también con las flechas ↑ ↓ del teclado)"
          style={{ position: 'fixed', right: right + 15, top: '50%', transform: 'translateY(-50%)', zIndex: 2000 }}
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
          className="flecha-slide"
          style={{ bottom: pick(bottom), right }}
          aria-label="Diapositiva siguiente"
          title="Diapositiva siguiente"
        >
          <FiArrowUp size={20} aria-hidden="true" style={{ transform: 'rotate(180deg)' }} />
        </button>
      )}
    </>
  );
}
