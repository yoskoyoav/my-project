import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds one self-contained ../index.html, which GitHub Pages serves as is.
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  // emptyOutDir must stay false: the output folder contains this source folder.
  build: { outDir: '..', emptyOutDir: false },
});
