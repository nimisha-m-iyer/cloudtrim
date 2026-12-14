const { z } = require('zod');
const { PROVIDERS, RESOURCE_TYPES, ENVIRONMENTS, STATUSES } = require('../utils/constants');

const resourceSchema = z.object({
  name: z.string({ required_error: 'Name is required' }).trim().min(2, 'Name must be at least 2 characters').max(100),
  provider: z.enum(PROVIDERS, { errorMap: () => ({ message: `Provider must be one of: ${PROVIDERS.join(', ')}` }) }),
  resourceType: z.enum(RESOURCE_TYPES, { errorMap: () => ({ message: `Type must be one of: ${RESOURCE_TYPES.join(', ')}` }) }),
  region: z.string({ required_error: 'Region is required' }).trim().min(2, 'Region is required').max(40),
  environment: z.enum(ENVIRONMENTS, { errorMap: () => ({ message: `Environment must be one of: ${ENVIRONMENTS.join(', ')}` }) }),
  status: z.enum(STATUSES, { errorMap: () => ({ message: `Status must be one of: ${STATUSES.join(', ')}` }) }).default('running'),
  owner: z.string().trim().max(80).optional().default(''),
  monthlyCost: z.coerce.number({ invalid_type_error: 'Monthly cost must be a number' }).min(0, 'Monthly cost cannot be negative').max(10000000),
  avgCpuUtilization: z.coerce.number().min(0, 'CPU must be between 0 and 100').max(100, 'CPU must be between 0 and 100').nullable().optional(),
});

module.exports = { resourceSchema };