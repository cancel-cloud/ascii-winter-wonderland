import { defineConfig } from 'vite';
export default defineConfig({ build: { rollupOptions: { input: { main: 'index.html', connect: 'connect.html' } } }, server: { host: '0.0.0.0', proxy: { '/api': 'http://127.0.0.1:8081', '/mcp': 'http://127.0.0.1:8081' } } });
