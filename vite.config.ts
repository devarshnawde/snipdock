import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import { copyFileSync, mkdirSync } from 'fs'

// Plugin to copy manifest and icons to dist
const copyExtensionFiles = () => {
  return {
    name: 'copy-extension-files',
    writeBundle() {
      // Copy manifest.json
      copyFileSync('manifest.json', 'dist/manifest.json')
      
      // Copy icons
      mkdirSync('dist/icons', { recursive: true })
      copyFileSync('icons/icon.svg', 'dist/icons/icon.svg')
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), copyExtensionFiles()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'index.html'),
      },
      output: {
        entryFileNames: 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]'
      }
    },
    // Ensure the popup HTML is copied to the root of dist
    copyPublicDir: false,
  },
  define: {
    'process.env': {}
  }
})
