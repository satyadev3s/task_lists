import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => {
  if (command === 'build' && process.env.VERCEL) {
    const apiUrl = process.env.VITE_API_URL || '';
    if (!apiUrl) {
      throw new Error(
        'VITE_API_URL is not set. Add it in Vercel -> Project Settings -> ' +
          'Environment Variables (e.g. https://your-api.onrender.com/api) and redeploy.'
      );
    }
    if (/^(https?:\/\/)?(localhost|127\.0\.0\.1)/i.test(apiUrl)) {
      throw new Error(
        `VITE_API_URL is "${apiUrl}" - a deployed site cannot reach your local ` +
          'machine. Point it at your deployed backend (https://...onrender.com/api).'
      );
    }
  }

  return {
    plugins: [react()],
    server: {
      port: 5173,
      open: false,
    },
  };
});
