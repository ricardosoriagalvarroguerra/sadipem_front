import { createContext, useContext } from 'react';

// Diapositiva actual y navegación, compartidas por App con SlideNav.
export const SlidesContext = createContext({ slides: [], index: -1, goTo: () => {} });

export function useSlides() {
  return useContext(SlidesContext);
}
