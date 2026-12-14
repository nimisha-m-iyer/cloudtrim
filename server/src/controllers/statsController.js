const Resource = require('../models/Resource');
const asyncHandler = require('../utils/asyncHandler');
const { buildSummary } = require('../services/wasteAnalyzer');

exports.summary = asyncHandler(async (req, res) => {
  const resources = await Resource.find().lean();
  res.json({ data: buildSummary(resources) });
});