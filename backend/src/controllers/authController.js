import express from 'express';
import * as authService from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

router.post('/login', asyncHandler(async (req, res) => {
  res.json(await authService.login(req.body ?? {}));
}));

router.post('/register', asyncHandler(async (req, res) => {
  res.json(await authService.register(req.body ?? {}));
}));

export default router;
