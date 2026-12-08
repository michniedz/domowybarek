import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import appShellPlugin from './vite-plugin-app-shell.js'
import devApiPlugin from './vite-plugin-dev-api.js'

// https://vite.dev/config/
export default defineConfig({
  devtools:
    process.env.VITE_DEVTOOLS === '0'
      ? false
      : {
          // Remove this `apply` property to enable devtools for build as well
          apply: 'serve',
        },
  plugins: [react(), devApiPlugin(), appShellPlugin()],
})
