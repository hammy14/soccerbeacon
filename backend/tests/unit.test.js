/**
 * Unit tests — no server or DB required (CI-safe).
 * Cover the highest-risk pure logic: auth guards and pagination validation.
 */
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-unit';

const jwt = require('jsonwebtoken');
const { verifyToken, isAdmin } = require('../middleware/auth');
const { validatePagination } = require('../middleware/validation');

function mockRes() {
  const r = { statusCode: 200, body: null };
  r.status = (c) => { r.statusCode = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  return r;
}

describe('verifyToken', () => {
  test('rejects a request with no token (401)', () => {
    const res = mockRes();
    let nexted = false;
    verifyToken({ headers: {} }, res, () => { nexted = true; });
    expect(res.statusCode).toBe(401);
    expect(nexted).toBe(false);
  });

  test('accepts a valid token and sets req.user', () => {
    const token = jwt.sign({ id: 5, role: 'admin' }, process.env.JWT_SECRET);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const res = mockRes();
    let nexted = false;
    verifyToken(req, res, () => { nexted = true; });
    expect(nexted).toBe(true);
    expect(req.user.id).toBe(5);
  });

  test('rejects a malformed token (401)', () => {
    const res = mockRes();
    let nexted = false;
    verifyToken({ headers: { authorization: 'Bearer not-a-jwt' } }, res, () => { nexted = true; });
    expect(res.statusCode).toBe(401);
    expect(nexted).toBe(false);
  });
});

describe('isAdmin', () => {
  test('blocks a non-admin (403)', () => {
    const res = mockRes();
    let nexted = false;
    isAdmin({ user: { role: 'editor' } }, res, () => { nexted = true; });
    expect(res.statusCode).toBe(403);
    expect(nexted).toBe(false);
  });

  test('allows an admin', () => {
    const res = mockRes();
    let nexted = false;
    isAdmin({ user: { role: 'admin' } }, res, () => { nexted = true; });
    expect(nexted).toBe(true);
  });
});

describe('validatePagination', () => {
  const run = (query) => {
    let nexted = false;
    validatePagination({ query }, mockRes(), () => { nexted = true; });
    return nexted;
  };

  test('accepts valid page/limit', () => {
    expect(run({ page: '2', limit: '24' })).toBe(true);
  });

  test('rejects limit over 1000', () => {
    expect(() => run({ limit: '5000' })).toThrow();
  });

  test('rejects page below 1', () => {
    expect(() => run({ page: '0' })).toThrow();
  });
});
