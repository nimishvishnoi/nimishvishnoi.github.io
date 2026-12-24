import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const verificationToken = env.VITE_GOOGLE_SITE_VERIFICATION?.trim();
  const hasVerificationToken = Boolean(
    verificationToken && !/^(your_|replace_|placeholder)/i.test(verificationToken)
  );
  const verificationTag =
    hasVerificationToken && verificationToken
      ? `<meta name="google-site-verification" content="${verificationToken.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}" />`
      : '';

  return {
    plugins: [
      react(),
      {
        name: 'google-site-verification',
        transformIndexHtml(html) {
          return html.replace('<!-- GOOGLE_SITE_VERIFICATION -->', verificationTag);
        },
      },
    ],
    resolve: { tsconfigPaths: true },
    base: '/',
    server: {
      port: 3000,
      open: true,
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      minify: 'terser',
      chunkSizeWarningLimit: 700,
      rolldownOptions: {
        output: {
          manualChunks(id) {
            if (/node_modules\/@?firebase\/firestore\//.test(id)) {
              return 'firestore-vendor';
            }
            if (id.includes('node_modules/@firebase/') || id.includes('node_modules/firebase/')) {
              return 'firebase-vendor';
            }
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
              return 'react-vendor';
            }

            if (id.includes('node_modules/framer-motion')) {
              return 'motion-vendor';
            }

            if (id.includes('node_modules/jspdf') || id.includes('node_modules/html2canvas')) {
              return 'pdf-vendor';
            }
          },
        },
      },
      // SEO and performance optimizations
      cssCodeSplit: true,
      reportCompressedSize: false,
      assetsInlineLimit: 4096,
    },
    // Performance optimizations
    optimizeDeps: {
      include: ['react', 'react-dom', 'framer-motion'],
    },
  };
});
