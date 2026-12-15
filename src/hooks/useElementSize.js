import { useEffect, useState } from 'react';

const VACIO = { width: 0, height: 0 };

/**
 * Tamaño real de un elemento, actualizado con ResizeObserver.
 * Devuelve [callbackRef, { width, height }]; vale 0 hasta la primera medición.
 */
export default function useElementSize() {
  const [node, setNode] = useState(null);
  const [size, setSize] = useState(VACIO);

  useEffect(() => {
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.floor(entry.contentRect.width);
      const height = Math.floor(entry.contentRect.height);
      setSize(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return [setNode, size];
}
