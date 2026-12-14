const { z } = require('zod');
const { PROVIDERS, RESOURCE_TYPES, ENVIRONMENTS, STATUSES } = require('../utils/constants');

const oneOf = (label, values) => z.enum(values, { error: `${label} must be one of: ${values.join(', ')}` });

const resourceSchema = z.object({
  name: z.string({ error: 'Name is required' }).trim().min(2, 'Name must be at least 2 characters').max(100),
  provider: oneOf('Provider', PROVIDERS),
  resourceType: oneOf('Type', RESOURCE_TYPES),
  region: z.string({ error: 'Region is required' }).trim().min(2, 'Region is required').max(40),
  environment: oneOf('Environment', ENVIRONMENTS),
  status: oneOf('Status', STATUSES).default('running'),
  owner: z.string().trim().max(80).optional().default(''),
  monthlyCost: z.coerce
    .number({ error: 'Monthly cost must be a number' })
    .min(0, 'Monthly cost cannot be negative')
    .max(10000000),
  avgCpuUtilization: z.coerce
    .number()
    .min(0, 'CPU must be between 0 and 100')
    .max(100, 'CPU must be between 0 and 100')
    .nullable()
    .optional(),
});

module.exports = { resourceSchema };