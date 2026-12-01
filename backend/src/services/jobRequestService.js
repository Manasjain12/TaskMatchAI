import { withTransaction } from '../db.js';
import * as users from '../repositories/userRepository.js';
import * as workers from '../repositories/workerRepository.js';
import * as jobs from '../repositories/jobRepository.js';
import * as requests from '../repositories/jobRequestRepository.js';
import { HttpError } from '../utils/httpError.js';
import { toInt, toNumber, clip } from '../utils/parse.js';

const ALLOWED_STATUSES = new Set(['ACCEPTED', 'REJECTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']);
const FREES_WORKER = new Set(['COMPLETED', 'REJECTED', 'CANCELLED']);

/** Customer sends a service request to a worker: creates the job + a PENDING job request. */
export async function createRequest(body = {}) {
  const userId = toInt(body.userId);
  const workerId = toInt(body.workerId);
  const { description } = body;
  if (userId === null || workerId === null || typeof description !== 'string' || description.trim() === '') {
    throw new HttpError(400, 'Customer, worker and problem description are required');
  }
  if (description.length > 1000) {
    throw new HttpError(400, 'The description is too long (maximum 1000 characters)');
  }

  const customer = await users.findById(userId);
  if (!customer) throw new HttpError(404, 'Customer not found');
  const worker = await workers.findById(workerId);
  if (!worker) throw new HttpError(404, 'Worker not found');
  if (!worker.available) throw new HttpError(409, 'This worker is currently unavailable');

  // Job + request are saved together or not at all
  const requestId = await withTransaction(async (conn) => {
    const jobId = await jobs.create({
      userId,
      workerId,
      description,
      category: clip(body.category, 80),
      problem: clip(body.problem, 255),
      urgency: clip(body.urgency, 30),
      requiredSkills: clip(body.requiredSkills, 1000),
      latitude: toNumber(body.latitude),
      longitude: toNumber(body.longitude),
      preferredTime: clip(body.preferredTime, 100),
      status: 'REQUESTED',
    }, conn);
    return requests.create(jobId, workerId, conn);
  });

  return requests.findViewById(requestId);
}

export async function listForCustomer(userId) {
  return requests.findCustomerViews(userId);
}

export async function listForWorker(userId) {
  return requests.findWorkerViews(userId);
}

/** Moves a request through its lifecycle (accept / reject / in progress / completed / cancelled). */
export async function updateStatus(requestId, body = {}) {
  const request = await requests.findById(requestId);
  if (!request) throw new HttpError(404, 'Request not found');

  const status = String(body.status ?? '').toUpperCase();
  if (!ALLOWED_STATUSES.has(status)) throw new HttpError(400, 'Unsupported request status');

  await withTransaction(async (conn) => {
    await requests.updateStatus(requestId, status, conn);
    await jobs.updateStatus(request.jobId, status, conn);
    if (status === 'ACCEPTED') await workers.setAvailable(request.workerId, false, conn);
    if (FREES_WORKER.has(status)) await workers.setAvailable(request.workerId, true, conn);
  });

  return requests.findViewById(requestId);
}
