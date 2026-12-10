import react from '@vitejs/plugin-react'
// defineConfig de "vitest/config" es el mismo de vite pero ademas acepta la parte "test"
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // configuracion de los tests (vitest usa este mismo archivo)
  test: {
    // jsdom = un navegador simulado (document, window, localStorage) para probar componentes sin abrir chrome
    environment: 'jsdom',
    // corre antes de cada archivo de tests
    setupFiles: ['src/test/setup.ts'],
    // node 25 trae su propio localStorage (experimental) y, sin un archivo configurado, queda roto
    // y tapa al de jsdom (localStorage.getItem is not a function). lo apago para los tests
    execArgv: ['--no-experimental-webstorage'],
    // antd es pesado para el navegador simulado: con varios archivos en paralelo, 5s (el default) no alcanza
    testTimeout: 15_000,
    // la url del back en los tests: una de mentira, los tests nunca le pegan al back real
    env: {
      VITE_API_URL: 'http://api-de-prueba/api',
    },
  },
})
