import express from 'express';
import * as matchingService from '../services/matchingService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.post('/baseline', asyncHandler(async (req, res) => {
  res.json(await matchingService.match(req.body ?? {}, false));
}));

router.post('/proposed', asyncHandler(async (req, res) => {
  res.json(await matchingService.match(req.body ?? {}, true));
}));

router.post('/compare', asyncHandler(async (req, res) => {
  res.json(await matchingService.compare(req.body ?? {}));
}));

export default router;
