import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type UserConfig } from 'vite'
import react from '@vitejs/plugin-react'

const rootDir = fileURLToPath(new URL('.', import.meta.url))

function resolveBuildConfig(mode: string): UserConfig['build'] {
  if (mode === 'admin') {
    return {
      outDir: 'dist/admin',
      rollupOptions: {
        input: path.resolve(rootDir, 'admin.html'),
      },
    }
  }

  return {
    outDir: 'dist/public',
    rollupOptions: {
      input: path.resolve(rootDir, 'index.html'),
    },
  }
}

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': path.resolve(rootDir, 'src/shared'),
      '@admin': path.resolve(rootDir, 'src/admin'),
      '@public': path.resolve(rootDir, 'src/public'),
    },
  },
  build: resolveBuildConfig(mode),
}))
