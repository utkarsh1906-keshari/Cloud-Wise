import { createApp } from './app.js';

/**
 * Vercel Express service entrypoint.
 * Exports the Express app without calling app.listen() so Vercel runs it as a serverless function.
 * Local dev and Render continue using src/server.js.
 */
const app = createApp();

export default app;
