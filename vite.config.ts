import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'places', test: /src[\\/]generated[\\/]places\.json$/ },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
});
