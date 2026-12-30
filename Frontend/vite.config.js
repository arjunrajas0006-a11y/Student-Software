import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The browser talks to one address; Vite passes API and image requests to Flask.
// Ports differ from Yuva Yoga (5000 and 5173) so both can run together.
const proxy = Object.fromEntries(['/api', '/uploads'].map((path) => [path, process.env.API_URL || 'http://127.0.0.1:5001']));

export default defineConfig({
  plugins: [react()],
  server: { host: '0.0.0.0', port: 5174, proxy },
  preview: { host: '0.0.0.0', port: 5174, proxy },
});
