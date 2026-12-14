/**
 * Waste detection rules. Pure functions (no DB access) so they are easy to unit test.
 *
 * Finding codes:
 *  ORPHANED  - resource is stopped/unattached but is still billed        -> 100% saving
 *  IDLE      - running compute/database with CPU below IDLE_CPU           -> 90% saving
 *  OVERSIZED - running compute/database with CPU below OVERSIZED_CPU      -> 50% saving
 *  NO_OWNER  - nobody is accountable for the resource (governance flag)   -> no saving
 */
const IDLE_CPU = 5;
const OVERSIZED_CPU = 20;
const CPU_BOUND_TYPES = ['compute', 'database'];

const round2 = (n) => Math.round(n * 100) / 100;

function analyzeResource(resource) {
  if (resource.wasteDismissed) return { findings: [], potentialSavings: 0 };

  const findings = [];
  const cost = resource.monthlyCost || 0;
  const isProd = resource.environment === 'production';

  if (['stopped', 'unattached'].includes(resource.status) && cost > 0) {
    findings.push({
      code: 'ORPHANED',
      severity: 'high',
      message:
        resource.status === 'unattached'
          ? 'Unattached resource is still billed. Snapshot it if needed, then delete.'
          : 'Stopped resource still incurs storage/IP charges. Delete it or schedule removal.',
      savings: round2(cost),
    });
  } else if (
    resource.status === 'running' &&
    CPU_BOUND_TYPES.includes(resource.resourceType) &&
    typeof resource.avgCpuUtilization === 'number'
  ) {
    const cpu = resource.avgCpuUtilization;
    if (cpu < IDLE_CPU) {
      findings.push({
        code: 'IDLE',
        severity: 'high',
        message: isProd
          ? `Average CPU is ${cpu}%. Production resource, so confirm with the owner before stopping it.`
          : `Average CPU is ${cpu}%. Stop it or add an off-hours schedule.`,
        savings: round2(cost * 0.9),
      });
    } else if (cpu < OVERSIZED_CPU) {
      findings.push({
        code: 'OVERSIZED',
        severity: 'medium',
        message: `Average CPU is ${cpu}%. Move to a smaller instance size.`,
        savings: round2(cost * 0.5),
      });
    }
  }

  if (!resource.owner || !resource.owner.trim()) {
    findings.push({
      code: 'NO_OWNER',
      severity: 'low',
      message: 'No owner assigned. Assign a team so someone can act on this resource.',
      savings: 0,
    });
  }

  const potentialSavings = round2(findings.reduce((sum, f) => sum + f.savings, 0));
  return { findings, potentialSavings };
}

function withAnalysis(resource) {
  return { ...resource, ...analyzeResource(resource) };
}

function groupSum(items, keyFn, valueFn) {
  return items.reduce((acc, item) => {
    const key = keyFn(item);
    acc[key] = round2((acc[key] || 0) + valueFn(item));
    return acc;
  }, {});
}

function buildSummary(resources) {
  const analyzed = resources.map(withAnalysis);
  const totalMonthlyCost = round2(analyzed.reduce((s, r) => s + r.monthlyCost, 0));
  const potentialSavings = round2(analyzed.reduce((s, r) => s + r.potentialSavings, 0));

  const findingsByCode = {};
  const savingsByCode = {};
  analyzed.forEach((r) =>
    r.findings.forEach((f) => {
      findingsByCode[f.code] = (findingsByCode[f.code] || 0) + 1;
      savingsByCode[f.code] = round2((savingsByCode[f.code] || 0) + f.savings);
    })
  );

  return {
    totalResources: analyzed.length,
    totalMonthlyCost,
    potentialSavings,
    wastePercent: totalMonthlyCost > 0 ? round2((potentialSavings / totalMonthlyCost) * 100) : 0,
    flaggedResources: analyzed.filter((r) => r.findings.length > 0).length,
    findingsByCode,
    savingsByCode,
    costByProvider: groupSum(analyzed, (r) => r.provider, (r) => r.monthlyCost),
    costByEnvironment: groupSum(analyzed, (r) => r.environment, (r) => r.monthlyCost),
    topSavings: analyzed
      .filter((r) => r.potentialSavings > 0)
      .sort((a, b) => b.potentialSavings - a.potentialSavings)
      .slice(0, 5)
      .map((r) => ({
        _id: r._id,
        name: r.name,
        provider: r.provider,
        environment: r.environment,
        potentialSavings: r.potentialSavings,
        finding: r.findings[0].code,
      })),
  };
}

module.exports = { analyzeResource, withAnalysis, buildSummary, IDLE_CPU, OVERSIZED_CPU };