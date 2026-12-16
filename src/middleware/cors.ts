import cors from 'cors';

const configuredOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:5173')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

export const corsOptions = {
  origin: configuredOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type', //Para enviar JSON
    'Authorization', //Para enviar tokens JWT
    'X-Requested-With',
    'Accept'
  ],
  exposedHeaders: ['Authorization'],
  optionsSuccessStatus: 200  // Para navegadores legacy
};

export const corsMiddleware = cors(corsOptions);

