require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Resource = require('./models/Resource');

// [name, provider, type, region, environment, status, owner, monthlyCost, cpu]
const rows = [
  ['web-prod-01', 'AWS', 'compute', 'ap-south-1', 'production', 'running', 'platform', 420, 46],
  ['orders-db-prod', 'AWS', 'database', 'ap-south-1', 'production', 'running', 'payments', 610, 38],
  ['analytics-vm', 'Azure', 'compute', 'centralindia', 'production', 'running', 'data', 380, 3],
  ['demo-api-server', 'AWS', 'compute', 'ap-south-1', 'development', 'running', '', 140, 2],
  ['staging-worker', 'GCP', 'compute', 'asia-south1', 'staging', 'running', 'backend', 220, 12],
  ['reports-db', 'Azure', 'database', 'centralindia', 'staging', 'running', 'data', 300, 15],
  ['old-backup-disk', 'AWS', 'storage', 'ap-south-1', 'development', 'unattached', '', 80, null],
  ['loadtest-vm', 'GCP', 'compute', 'asia-south1', 'staging', 'stopped', 'qa', 60, null],
  ['unused-public-ip', 'Azure', 'network', 'centralindia', 'development', 'unattached', '', 4, null],
  ['assets-bucket', 'AWS', 'storage', 'us-east-1', 'production', 'running', 'web', 95, null],
  ['ml-training-vm', 'GCP', 'compute', 'us-central1', 'development', 'running', 'ml', 540, 1],
  ['auth-service', 'AWS', 'compute', 'ap-south-1', 'production', 'running', 'platform', 260, 55],
];

const resources = rows.map(
  ([name, provider, resourceType, region, environment, status, owner, monthlyCost, avgCpuUtilization]) => ({
    name, provider, resourceType, region, environment, status, owner, monthlyCost, avgCpuUtilization,
  })
);

(async () => {
  try {
    await connectDB(process.env.MONGODB_URI);
    await Resource.deleteMany({});
    await Resource.syncIndexes(); // also drops outdated indexes
    await Resource.insertMany(resources);
    console.log(`Seeded ${resources.length} resources`);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();