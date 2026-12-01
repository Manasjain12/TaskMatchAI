import * as users from '../repositories/userRepository.js';
import { HttpError } from '../utils/httpError.js';
import { DEFAULT_LATITUDE, DEFAULT_LONGITUDE } from '../matching/rank.js';

// NOTE: demo authentication only (plain-text comparison, non-signed token) - same behaviour as the
// original Spring Boot version. Replace with bcrypt + signed JWT before any real deployment.

const authResponse = (u, token) => ({
  userId: u.id, name: u.name, email: u.email, role: u.role, token,
});

export async function login({ email, password } = {}) {
  if (!email || !password) throw new HttpError(400, 'Email and password are required');
  const user = await users.findByEmail(email);
  if (!user || user.password !== password) throw new HttpError(401, 'Invalid credentials');
  return authResponse(user, `demo-${user.id}-${Date.now()}`);
}

export async function register({ email, password } = {}) {
  if (!email || !password) throw new HttpError(400, 'Email and password are required');
  if (await users.findByEmail(email)) throw new HttpError(409, 'Email already registered');
  const name = String(email).split('@')[0];
  const id = await users.create({
    name, email, password, role: 'USER', latitude: DEFAULT_LATITUDE, longitude: DEFAULT_LONGITUDE,
  });
  return authResponse({ id, name, email, role: 'USER' }, `demo-${id}`);
}
