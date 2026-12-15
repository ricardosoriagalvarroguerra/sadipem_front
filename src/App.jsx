import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { SlidesContext } from './components/layout/slides';
import BrasilPage from './pages/BrasilPage';
import ClustersPage from './pages/ClustersPage';
import DescripcionMercadoPage from './pages/DescripcionMercadoPage';
import FinanciadorMontosPage from './pages/FinanciadorMontosPage';
import HomePage from './pages/HomePage';
import OportunidadesPage from './pages/OportunidadesPage';
import RegionesFinanciadorPage from './pages/RegionesFinanciadorPage';

// Diapositivas en orden: las flechas, los puntos de progreso y el teclado siguen este orden.
const SLIDES = [
  { path: '/brasil', titulo: 'Externo vs Interno', Page: BrasilPage },
  { path: '/financiador-montos', titulo: 'Financiador por montos', Page: FinanciadorMontosPage },
  { path: '/regiones-financiador', titulo: 'Regiones por financiador', Page: RegionesFinanciadorPage },
  { path: '/descripcion-mercado', titulo: 'Descripción de mercado', Page: DescripcionMercadoPage },
  { path: '/clusters', titulo: 'Mercado tripartito', Page: ClustersPage },
  { path: '/oportunidades', titulo: 'Oportunidades', Page: OportunidadesPage },
];

// Elementos donde las flechas del teclado ya tienen otro uso.
const EDITABLES = 'input, textarea, select, [contenteditable="true"], [role="tab"]';

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const index = SLIDES.findIndex(s => s.path === location.pathname);

  const goTo = useCallback(i => {
    if (i < 0) navigate('/');
    else if (i < SLIDES.length) navigate(SLIDES[i].path);
  }, [navigate]);

  // ← / → y Re Pág / Av Pág cambian de diapositiva.
  useEffect(() => {
    if (index < 0) return undefined;
    function onKey(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
      if (e.target.closest?.(EDITABLES)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        if (index < SLIDES.length - 1) { e.preventDefault(); goTo(index + 1); }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goTo(index - 1);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, goTo]);

  // Título de la pestaña según la diapositiva.
  useEffect(() => {
    const base = 'Contexto Estratégico · SADIPEM Brasil';
    document.title = index >= 0 ? `${SLIDES[index].titulo} · ${base}` : base;
  }, [index]);

  const contexto = useMemo(() => ({ slides: SLIDES, index, goTo }), [index, goTo]);

  return (
    <SlidesContext.Provider value={contexto}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -40 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
          style={{ minHeight: '100vh' }}
        >
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            {SLIDES.map(({ path, Page }, i) => (
              <Route
                key={path}
                path={path}
                element={<Page onBack={() => goTo(i - 1)} onNext={i < SLIDES.length - 1 ? () => goTo(i + 1) : undefined} />}
              />
            ))}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </SlidesContext.Provider>
  );
}
