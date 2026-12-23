import express from 'express';
import { apiRouter } from '../server/routes.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiRouter);

export default app;
