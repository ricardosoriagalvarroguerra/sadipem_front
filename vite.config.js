import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Encabezados de caché para `vite preview` (npm start). Ojo: en Railway el
// sitio no se sirve con `vite preview`, así que allá esto no se aplica.
// Los archivos de /assets llevan un hash en el nombre (cambian de nombre si
// cambia el contenido), así que el navegador puede guardarlos para siempre. El
// resto (index.html, geojson) se revalida en cada visita para que un
// despliegue nuevo se vea de inmediato.
const cachePreview = {
  name: 'cache-preview',
  configurePreviewServer(server) {
    server.middlewares.use((req, res, next) => {
      const ruta = (req.url || '').split('?')[0];
      res.setHeader('Cache-Control', ruta.startsWith('/assets/')
        ? 'public, max-age=31536000, immutable'
        : 'no-cache');
      next();
    });
  },
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), cachePreview],
  build: {
    rollupOptions: {
      output: {
        // Librerías en archivos aparte: cambian poco, así el navegador las
        // reutiliza de la caché entre despliegues del código de la app.
        manualChunks: {
          d3: ['d3'],
          react: ['react', 'react-dom', 'react-router-dom'],
          motion: ['framer-motion'],
        },
      },
    },
  },
})
