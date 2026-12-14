require('dotenv').config();
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const createApp = require('../src/app');
const Resource = require('../src/models/Resource');

// Use TEST_MONGODB_URI if set, otherwise a temporary in-memory MongoDB.
const testUri = process.env.TEST_MONGODB_URI;

// Safety: tests delete data, so never allow a non-test database.
if (testUri && !/\/[^/?]+_test(\?|$)/.test(testUri)) {
  throw new Error('TEST_MONGODB_URI must point to a database ending in _test');
}

jest.setTimeout(30000); // a cloud database is slower than a local one

const app = createApp();
let mongo;

const sample = {
  name: 'test-vm', provider: 'AWS', resourceType: 'compute', region: 'ap-south-1',
  environment: 'development', status: 'running', owner: 'team-a', monthlyCost: 100, avgCpuUtilization: 2,
};
const create = (overrides = {}) => request(app).post('/api/resources').send({ ...sample, ...overrides });

beforeAll(async () => {
  if (!testUri) mongo = await MongoMemoryServer.create();
    await mongoose.connect(testUri || mongo.getUri(), {
    // Workaround for a MongoDB driver 7.6 bug under Jest (NODE-7832)
    runtimeAdapters: { os: require('os') },
  });
  await Resource.init(); // build the unique index before testing duplicates
  await Resource.deleteMany({});
}, 600000);

afterEach(() => Resource.deleteMany({}));

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

describe('Resource API', () => {
  test('creates a resource and returns its analysis', async () => {
    const res = await create();
    expect(res.status).toBe(201);
    expect(res.body.data.potentialSavings).toBe(90);
  });

  test('rejects invalid input with field errors', async () => {
    const res = await request(app).post('/api/resources').send({ name: 'a', provider: 'Oracle', monthlyCost: -5 });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['name', 'provider', 'monthlyCost']));
  });

  test('rejects malformed JSON', async () => {
    const res = await request(app).post('/api/resources').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });

  test('blocks duplicates but allows the same name in another environment', async () => {
    await create();
    expect((await create()).status).toBe(409);
    expect((await create({ environment: 'production' })).status).toBe(201);
  });

  test('filters by provider and by waste', async () => {
    await create({ name: 'idle-vm' });
    await create({ name: 'busy-vm', provider: 'Azure', avgCpuUtilization: 60 });

    const azure = await request(app).get('/api/resources?provider=Azure');
    expect(azure.body.data.map((r) => r.name)).toEqual(['busy-vm']);

    const waste = await request(app).get('/api/resources?wasteOnly=true');
    expect(waste.body.data.map((r) => r.name)).toEqual(['idle-vm']);
  });

  test('paginates results', async () => {
    for (const name of ['vm-a', 'vm-b', 'vm-c']) await create({ name });
    const res = await request(app).get('/api/resources?limit=2&page=2');
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toMatchObject({ total: 3, pages: 2 });
  });

  test('treats regex characters in search as plain text', async () => {
    await create();
    const res = await request(app).get('/api/resources?search=.*');
    expect(res.body.meta.total).toBe(0);
  });

  test('updates, dismisses and deletes a resource', async () => {
    const { body } = await create();
    const url = `/api/resources/${body.data._id}`;

    const updated = await request(app).put(url).send({ ...sample, monthlyCost: 200 });
    expect(updated.body.data.potentialSavings).toBe(180);

    const dismissed = await request(app).patch(`${url}/dismiss`);
    expect(dismissed.body.data.potentialSavings).toBe(0);

    expect((await request(app).delete(url)).status).toBe(204);
    expect((await request(app).get(url)).status).toBe(404);
  });

  test('returns 400 for an invalid id', async () => {
    const res = await request(app).get('/api/resources/abc');
    expect(res.status).toBe(400);
  });

  test('returns summary numbers', async () => {
    await create();
    const res = await request(app).get('/api/stats/summary');
    expect(res.body.data).toMatchObject({ totalResources: 1, totalMonthlyCost: 100, potentialSavings: 90 });
  });
});