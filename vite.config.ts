import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Avoid a dependency-discovery reload (and interrupted audio) on first selection.
  optimizeDeps: { include: ['@react-three/fiber', 'three', 'three/addons/postprocessing/Pass.js'] },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three\.core\.js$/ },
            { name: 'three-renderer', test: /three\.module\.js$/ },
          ],
        },
      },
    },
  },
})
