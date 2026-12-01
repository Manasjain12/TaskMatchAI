import express from 'express';
import * as jobRequestService from '../services/jobRequestService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { toInt } from '../utils/parse.js';

const router = express.Router();

const idParam = (value, label) => {
  const id = toInt(value);
  if (id === null) throw new HttpError(400, `Invalid ${label}`);
  return id;
};

router.post('/', asyncHandler(async (req, res) => {
  res.status(201).json(await jobRequestService.createRequest(req.body ?? {}));
}));

router.get('/customer/:userId', asyncHandler(async (req, res) => {
  res.json(await jobRequestService.listForCustomer(idParam(req.params.userId, 'user id')));
}));

router.get('/worker/:userId', asyncHandler(async (req, res) => {
  res.json(await jobRequestService.listForWorker(idParam(req.params.userId, 'user id')));
}));

router.patch('/:requestId/status', asyncHandler(async (req, res) => {
  res.json(await jobRequestService.updateStatus(idParam(req.params.requestId, 'request id'), req.body ?? {}));
}));

export default router;
