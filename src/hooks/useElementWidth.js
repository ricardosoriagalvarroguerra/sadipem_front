import { useEffect, useState } from 'react';

/**
 * Ancho real de un elemento, actualizado con ResizeObserver.
 * Devuelve [callbackRef, ancho]; el ancho es 0 hasta la primera medición.
 */
export default function useElementWidth() {
  const [node, setNode] = useState(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return [setNode, width];
}
