import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import securityHeaders from './security-headers.json'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const firebaseHost = env.VITE_FIREBASE_PROJECT_ID
    ? `https://${env.VITE_FIREBASE_PROJECT_ID}.firebaseapp.com`
    : null

  return {
    plugins: [react()],
    // `npm run preview` serves the production build with the same security headers as the live site.
    preview: {
      headers: Object.fromEntries(
        Object.entries(securityHeaders)
          .filter(([k]) => k !== 'Strict-Transport-Security')
          .map(([k, v]) => [k, k === 'Content-Security-Policy' ? v.replace('; upgrade-insecure-requests', '') : v])
      ),
    },
    build: {
      target: 'es2020',
      cssCodeSplit: true,
      rollupOptions: {
        output: {
          // Long-lived, separately cached vendor chunks.
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('firebase') || id.includes('@firebase')) return 'firebase'
              if (id.includes('react')) return 'react'
            }
          },
        },
      },
    },
    // Serve Firebase's sign-in handler from our own address so Google sign-in
    // works in browsers that block third-party storage (Chrome, Safari).
    server: firebaseHost
      ? {
          proxy: {
            '/__/auth': { target: firebaseHost, changeOrigin: true },
            '/__/firebase': { target: firebaseHost, changeOrigin: true },
          },
        }
      : undefined,
  }
})
