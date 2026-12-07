import http from 'node:http';

process.env.MONGO_URI = process.env.REPRO_MONGO_URI;
process.env.JWT_ACCESS_SECRET = 'local-repro-access-secret-32-chars-min';
process.env.JWT_REFRESH_SECRET = 'local-repro-refresh-secret-32-chars-min';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.NODE_ENV = 'production';

const { default: handler } = await import('./api/index.js');

const server = http.createServer(handler);
server.listen(5098, () => console.log('REPRO_API_READY on http://localhost:5098'));
