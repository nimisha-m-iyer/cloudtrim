const { Schema, model } = require('mongoose');
const { PROVIDERS, RESOURCE_TYPES, ENVIRONMENTS, STATUSES } = require('../utils/constants');

const resourceSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    provider: { type: String, required: true, enum: PROVIDERS },
    resourceType: { type: String, required: true, enum: RESOURCE_TYPES },
    region: { type: String, required: true, trim: true, maxlength: 40 },
    environment: { type: String, required: true, enum: ENVIRONMENTS },
    status: { type: String, required: true, enum: STATUSES, default: 'running' },
    owner: { type: String, trim: true, default: '', maxlength: 80 },
    monthlyCost: { type: Number, required: true, min: 0, max: 10000000 },
    // Average CPU over the last 14 days (%). null = metric not available (e.g. storage).
    avgCpuUtilization: { type: Number, min: 0, max: 100, default: null },
    // Team reviewed the finding and chose to keep the resource as-is.
    wasteDismissed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// The same resource name cannot be registered twice in one provider/region.
// The same resource name cannot be registered twice in one provider/region/environment.
resourceSchema.index({ name: 1, provider: 1, region: 1, environment: 1 }, { unique: true });
resourceSchema.index({ environment: 1, provider: 1 });
resourceSchema.index({ monthlyCost: -1 }); // the inventory list is always sorted by cost
module.exports = model('Resource', resourceSchema);