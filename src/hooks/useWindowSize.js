import { useEffect, useState } from 'react';
import { MOBILE_BREAKPOINT } from '../lib/config';

function readSize() {
  return { width: window.innerWidth, height: window.innerHeight };
}

/**
 * Tamaño de la ventana. Agrupa los eventos de resize en un frame: los gráficos
 * de D3 se redibujan con cada cambio y antes lo hacían decenas de veces por segundo.
 */
export default function useWindowSize() {
  const [size, setSize] = useState(readSize);

  useEffect(() => {
    let frame = 0;
    function handleResize() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setSize(readSize()));
    }
    window.addEventListener('resize', handleResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return { ...size, isMobile: size.width < MOBILE_BREAKPOINT };
}
