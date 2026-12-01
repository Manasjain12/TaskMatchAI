import express from 'express';
import { analyze } from '../services/jobAnalyzerService.js';

const router = express.Router();

router.post('/analyze', (req, res) => {
  res.json(analyze((req.body ?? {}).text));
});

export default router;
