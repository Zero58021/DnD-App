// test_routes_unit.js
// Unit test for Express router handlers without network socket binding
import dndRouter from '../routes/dndRoutes.js';
import assert from 'assert';

function mockRequest(url, query = {}, params = {}) {
  return {
    url,
    query,
    params,
    headers: {}
  };
}

function mockResponse(callback) {
  const res = {
    statusCode: 200,
    headers: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      callback(this.statusCode, data);
    },
    setHeader(name, value) {
      this.headers[name] = value;
    }
  };
  return res;
}

function executeRoute(method, path, query = {}, params = {}) {
  return new Promise((resolve, reject) => {
    // Find matching route in router stack
    const route = dndRouter.stack.find(layer => {
      if (!layer.route) return false;
      const match = layer.route.path === path;
      return match && layer.route.methods[method.toLowerCase()];
    });

    if (!route) {
      return reject(new Error(`Route not found: ${method} ${path}`));
    }

    const req = mockRequest(path, query, params);
    const res = mockResponse((status, body) => {
      resolve({ status, body });
    });

    // Execute the route handlers
    const handler = route.route.stack[0].handle;
    handler(req, res);
  });
}

async function runTests() {
  console.log("Testing D&D Router Handlers directly...");

  // 1. Rulesets
  let res = await executeRoute('GET', '/rulesets');
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body.rulesets, ['2014', '2024']);
  console.log('[PASS] GET /rulesets');

  // 2. Species-races
  res = await executeRoute('GET', '/species-races', { ruleset: '2024', locale: 'es' });
  assert.strictEqual(res.status, 200);
  assert(Array.isArray(res.body) && res.body.length >= 9);
  assert(res.body.some(s => s.id === 'goliath'));
  console.log('[PASS] GET /species-races');

  // 3. Species by ID
  res = await executeRoute('GET', '/species-races/:id', { ruleset: '2024', locale: 'es' }, { id: 'goliath' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.name, 'Goliat');
  console.log('[PASS] GET /species-races/:id (Goliat)');

  // 4. Backgrounds
  res = await executeRoute('GET', '/backgrounds', { ruleset: '2024', locale: 'es' });
  assert.strictEqual(res.status, 200);
  assert(res.body.length >= 12);
  console.log('[PASS] GET /backgrounds');

  // 5. Classes
  res = await executeRoute('GET', '/classes', { ruleset: '2024', locale: 'es' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.length, 15);
  console.log('[PASS] GET /classes (15)');

  // 5b. Subclasses
  res = await executeRoute('GET', '/subclasses', { ruleset: '2024', locale: 'es' });
  assert.strictEqual(res.status, 200);
  assert(res.body.length >= 140);
  console.log(`[PASS] GET /subclasses (${res.body.length})`);

  // 6. Class Progression
  res = await executeRoute('GET', '/classes/:id/progression', { level: '5', ruleset: '2024' }, { id: 'paladin' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.level, 5);
  console.log('[PASS] GET /classes/:id/progression');

  // 7. Weapon Masteries
  res = await executeRoute('GET', '/weapon-masteries', { locale: 'es' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.length, 8);
  console.log('[PASS] GET /weapon-masteries');

  // 8. Feats
  res = await executeRoute('GET', '/feats', { category: 'epic_boon', locale: 'en' });
  assert.strictEqual(res.status, 200);
  assert(res.body.every(f => f.category === 'epic_boon'));
  console.log('[PASS] GET /feats?category=epic_boon');

  // 9. Spells
  res = await executeRoute('GET', '/spells', { level: '1', school: 'Abjuration', ruleset: '2024', locale: 'es' });
  assert.strictEqual(res.status, 200);
  assert(res.body.some(s => s.id === 'cure_wounds'));
  console.log('[PASS] GET /spells (Abjuration 2024 Cure Wounds)');

  // 10. Search
  res = await executeRoute('GET', '/search', { q: 'Alerta', locale: 'es' });
  assert.strictEqual(res.status, 200);
  assert(res.body.feats.length > 0);
  console.log('[PASS] GET /search');

  console.log("\nALL DIRECT ROUTE HANDLER TESTS PASSED!");
}

runTests().catch(err => {
  console.error("Test failed:", err);
  process.exit(1);
});

