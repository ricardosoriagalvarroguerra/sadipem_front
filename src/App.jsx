import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { SlidesContext } from './components/layout/slides';
import { precargarExplorador, precargarExploradorEnReposo } from './lib/precarga';
import BrasilPage from './pages/BrasilPage';
import ClustersPage from './pages/ClustersPage';
import DescripcionMercadoPage from './pages/DescripcionMercadoPage';
import FinanciadorMontosPage from './pages/FinanciadorMontosPage';
import HomePage from './pages/HomePage';
import OportunidadesPage from './pages/OportunidadesPage';
import RegionesFinanciadorPage from './pages/RegionesFinanciadorPage';

// El explorador se carga aparte: solo lo descarga quien entra a /explorar.
const ExplorarPage = lazy(() => import('./pages/ExplorarPage'));

// Diapositivas en orden: las flechas, los puntos de progreso y el teclado siguen este orden.
const SLIDES = [
  { path: '/brasil', titulo: 'Externo vs. interno', Page: BrasilPage },
  { path: '/financiador-montos', titulo: 'Financiador por montos', Page: FinanciadorMontosPage },
  { path: '/regiones-financiador', titulo: 'Regiones por financiador', Page: RegionesFinanciadorPage },
  { path: '/descripcion-mercado', titulo: 'Descripción de mercado', Page: DescripcionMercadoPage },
  { path: '/clusters', titulo: 'Mercado tripartito', Page: ClustersPage },
  { path: '/oportunidades', titulo: 'Oportunidades', Page: OportunidadesPage },
];

// Elementos donde las flechas del teclado ya tienen otro uso.
const EDITABLES = 'input, textarea, select, [contenteditable="true"], [role="tab"]';
// Pausa mínima entre dos cambios de diapositiva con el teclado (dura la animación).
const PAUSA_MS = 700;

const enElBorde = haciaAbajo => {
  if (!haciaAbajo) return window.scrollY <= 2;
  return window.innerHeight + Math.ceil(window.scrollY) >= document.documentElement.scrollHeight - 2;
};

// La diapositiva nueva entra desde abajo al avanzar y desde arriba al volver.
const variantes = {
  entrar: dir => ({ opacity: 0, y: 40 * dir }),
  visible: { opacity: 1, y: 0 },
  salir: dir => ({ opacity: 0, y: -40 * dir }),
};

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const index = SLIDES.findIndex(s => s.path === location.pathname);
  const [direccion, setDireccion] = useState(1);
  const ultimoCambio = useRef(0);

  const goTo = useCallback(i => {
    setDireccion(i >= index ? 1 : -1);
    if (i < 0) navigate('/');
    else if (i < SLIDES.length) navigate(SLIDES[i].path);
  }, [navigate, index]);

  /*
   * Teclado en las diapositivas:
   * - ↓ / Av Pág: si la página tiene scroll, primero baja; al llegar al final pasa a la siguiente.
   * - ↑ / Re Pág: igual hacia arriba; desde arriba de todo vuelve a la anterior.
   * - → / ←: siguiente / anterior directamente.
   */
  useEffect(() => {
    if (index < 0) return undefined;
    function onKey(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      if (e.target.closest?.(EDITABLES)) return;
      const adelante = e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowRight';
      const atras = e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'ArrowLeft';
      if (!adelante && !atras) return;
      const horizontal = e.key === 'ArrowRight' || e.key === 'ArrowLeft';
      // Con scroll pendiente, ↑/↓ y Re Pág/Av Pág desplazan la página como siempre.
      if (!horizontal && !enElBorde(adelante)) return;
      const destino = adelante ? index + 1 : index - 1;
      if (destino >= SLIDES.length) return;
      e.preventDefault();
      // Mantener apretada la tecla no debe saltar varias diapositivas.
      if (e.repeat || Date.now() - ultimoCambio.current < PAUSA_MS) return;
      ultimoCambio.current = Date.now();
      goTo(destino);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, goTo]);

  // Título de la pestaña según la diapositiva.
  useEffect(() => {
    const base = 'Contexto estratégico · SADIPEM Brasil';
    if (location.pathname === '/explorar') document.title = `Explorar datos · ${base}`;
    else document.title = index >= 0 ? `${SLIDES[index].titulo} · ${base}` : base;
  }, [index, location.pathname]);

  // El explorador se precarga: en paralelo si se entra directo a /explorar
  // (sin esperar a que baje su código) y si no, en un momento libre.
  useEffect(() => {
    if (window.location.pathname.startsWith('/explorar')) {
      precargarExplorador();
      return undefined;
    }
    return precargarExploradorEnReposo();
  }, []);

  // Al cambiar de página se empieza desde arriba.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const contexto = useMemo(() => ({ slides: SLIDES, index, goTo }), [index, goTo]);

  return (
    <MotionConfig reducedMotion="user">
      <SlidesContext.Provider value={contexto}>
        <AnimatePresence mode="wait" initial={false} custom={direccion}>
          <motion.div
            key={location.pathname}
            custom={direccion}
            variants={variantes}
            initial="entrar"
            animate="visible"
            exit="salir"
            transition={{ duration: 0.4, ease: 'easeInOut' }}
            style={{ minHeight: '100vh' }}
          >
            <Suspense fallback={<div role="status" style={{ padding: '120px 2rem', textAlign: 'center', color: '#666' }}>Cargando…</div>}>
              <Routes location={location}>
                <Route path="/" element={<HomePage />} />
                {SLIDES.map(({ path, Page }, i) => (
                  <Route
                    key={path}
                    path={path}
                    element={<Page onBack={() => goTo(i - 1)} onNext={i < SLIDES.length - 1 ? () => goTo(i + 1) : undefined} />}
                  />
                ))}
                <Route path="/explorar" element={<ExplorarPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </SlidesContext.Provider>
    </MotionConfig>
  );
}
