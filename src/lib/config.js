// URL del backend (sadipem_back). Vite la fija al compilar desde .env o el entorno.
export const API_URL = import.meta.env.VITE_API_URL;

// Paleta institucional.
export const ROJO = '#c1121f';
export const GRIS = '#888';
export const FONDO = '#f7f7f9';

// Altura de la barra superior fija (TopBar).
export const TOPBAR_HEIGHT = 72;

// Margen derecho reservado para las flechas fijas de navegación (escritorio).
export const NAV_GUTTER = 96;

export const EXPLORAR_DATOS_URL = 'https://sadipemxfonplata.streamlit.app';

// Ancho a partir del cual se usa el diseño de escritorio (debajo, una sola columna:
// celulares y tablets en vertical).
export const MOBILE_BREAKPOINT = 900;
