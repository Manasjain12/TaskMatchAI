import express from 'express';
import cors from 'cors';
import authController from './controllers/authController.js';
import analyzeController from './controllers/analyzeController.js';
import matchingController from './controllers/matchingController.js';
import jobRequestController from './controllers/jobRequestController.js';
import { HttpError } from './utils/httpError.js';

export function createApp() {
  const app = express();

  app.use(cors());          // same as @CrossOrigin(origins = "*") in the Spring Boot version
  app.use(express.json());

  app.get('/api/health', (req, res) => res.json({ status: 'UP' }));

  app.use('/api/auth', authController);
  app.use('/api/ai', analyzeController);
  app.use('/api/matching', matchingController);
  app.use('/api/requests', jobRequestController);

  app.use((req, res) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
  });

  // Central error handler - always responds with { message } which the frontend displays
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ message: err.message });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ message: 'Malformed JSON in request body' });
    }
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'That record already exists' });
    }
    console.error(err);
    return res.status(500).json({ message: 'Internal server error' });
  });

  return app;
}
