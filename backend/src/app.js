import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import healthRouter from './routes/health.js';
import estimateRouter from './routes/estimate.js';
import scenariosRouter from './routes/scenarios.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(
    cors({
      origin(origin, callback) {
        // Allow server-to-server requests (curl, Postman, health checks) with no Origin header
        if (!origin) return callback(null, true);
        if (env.frontendOrigins.includes('*') || env.frontendOrigins.includes(origin)) {
          return callback(null, true);
        }
        // Allow same-project Vercel deployment domains (preview and production custom domains)
        if (
          (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`) ||
          (process.env.VERCEL_PROJECT_PRODUCTION_URL &&
            origin === `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
          /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
        ) {
          return callback(null, true);
        }
        const corsErr = new Error(`Origin ${origin} is not allowed by CORS policy.`);
        corsErr.statusCode = 403;
        return callback(corsErr);
      },
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
    })
  );

  app.use(express.json({ limit: '256kb' }));

  app.get('/', (_req, res) => {
    res.json({
      name: 'CloudWise API',
      problem: 2,
      endpoints: ['/health', '/api/config', '/api/estimate', '/api/scenarios', '/api/scenarios/:id'],
    });
  });

  app.use('/health', healthRouter);
  app.use('/api', estimateRouter);
  app.use('/api/scenarios', scenariosRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
