const Resource = require('../models/Resource');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { withAnalysis } = require('../services/wasteAnalyzer');
const { PROVIDERS, ENVIRONMENTS, STATUSES, RESOURCE_TYPES } = require('../utils/constants');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const oneOf = (value, allowed) => (typeof value === 'string' && allowed.includes(value) ? value : undefined);

exports.list = asyncHandler(async (req, res) => {
  const { search, wasteOnly } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

  // Only whitelisted string values reach the query (prevents NoSQL operator injection).
  const filter = {};
  const provider = oneOf(req.query.provider, PROVIDERS);
  const environment = oneOf(req.query.environment, ENVIRONMENTS);
  const status = oneOf(req.query.status, STATUSES);
  const resourceType = oneOf(req.query.resourceType, RESOURCE_TYPES);
  if (provider) filter.provider = provider;
  if (environment) filter.environment = environment;
  if (status) filter.status = status;
  if (resourceType) filter.resourceType = resourceType;
  if (typeof search === 'string' && search.trim()) {
    filter.name = { $regex: escapeRegex(search.trim()), $options: 'i' };
  }

  // Waste findings are derived (not stored), so filtering/pagination happens after analysis.
  let items = (await Resource.find(filter).sort({ monthlyCost: -1 }).lean()).map(withAnalysis);
  if (wasteOnly === 'true') items = items.filter((r) => r.findings.length > 0);

  const total = items.length;
  res.json({
    data: items.slice((page - 1) * limit, page * limit),
    meta: { total, page, limit, pages: Math.max(Math.ceil(total / limit), 1) },
  });
});

exports.getOne = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id).lean();
  if (!resource) throw new ApiError(404, 'Resource not found');
  res.json({ data: withAnalysis(resource) });
});

exports.create = asyncHandler(async (req, res) => {
  const resource = await Resource.create(req.body);
  res.status(201).json({ data: withAnalysis(resource.toObject()) });
});

exports.update = asyncHandler(async (req, res) => {
  const resource = await Resource.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).lean();
  if (!resource) throw new ApiError(404, 'Resource not found');
  res.json({ data: withAnalysis(resource) });
});

// Toggle "we reviewed this and are keeping it" so it stops counting as waste.
exports.toggleDismiss = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) throw new ApiError(404, 'Resource not found');
  resource.wasteDismissed = !resource.wasteDismissed;
  await resource.save();
  res.json({ data: withAnalysis(resource.toObject()) });
});

exports.remove = asyncHandler(async (req, res) => {
  const resource = await Resource.findByIdAndDelete(req.params.id);
  if (!resource) throw new ApiError(404, 'Resource not found');
  res.status(204).end();
});