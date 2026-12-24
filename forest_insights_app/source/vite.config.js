import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

// Builds one self-contained ../index.html, which GitHub Pages serves as is.
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    // The component lives at the repository root, outside this folder's node_modules.
    alias: ['react', 'lucide-react', 'recharts'].map((name) => ({
      find: new RegExp(`^${name}(?=$|/)`),
      replacement: here(`./node_modules/${name}`),
    })),
  },
  server: { fs: { allow: [here('../..')] } },
  // emptyOutDir must stay false: the output folder contains this source folder.
  build: { outDir: '..', emptyOutDir: false },
});
