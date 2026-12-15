import { AnimatePresence, motion } from 'framer-motion';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import BrasilPage from './pages/BrasilPage';
import ClustersPage from './pages/ClustersPage';
import DescripcionMercadoPage from './pages/DescripcionMercadoPage';
import FinanciadorMontosPage from './pages/FinanciadorMontosPage';
import HomePage from './pages/HomePage';
import OportunidadesPage from './pages/OportunidadesPage';
import RegionesFinanciadorPage from './pages/RegionesFinanciadorPage';

// Diapositivas en orden: las flechas de cada una llevan a la anterior y a la siguiente.
const SLIDES = [
  { path: '/brasil', Page: BrasilPage },
  { path: '/financiador-montos', Page: FinanciadorMontosPage },
  { path: '/regiones-financiador', Page: RegionesFinanciadorPage },
  { path: '/descripcion-mercado', Page: DescripcionMercadoPage },
  { path: '/clusters', Page: ClustersPage },
  { path: '/oportunidades', Page: OportunidadesPage },
];

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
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
          {SLIDES.map(({ path, Page }, i) => {
            const prev = i === 0 ? '/' : SLIDES[i - 1].path;
            const next = SLIDES[i + 1]?.path;
            return (
              <Route
                key={path}
                path={path}
                element={<Page onBack={() => navigate(prev)} onNext={next ? () => navigate(next) : undefined} />}
              />
            );
          })}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}
