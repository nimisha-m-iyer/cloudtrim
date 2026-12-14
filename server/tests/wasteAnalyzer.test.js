const { analyzeResource, buildSummary } = require('../src/services/wasteAnalyzer');

const base = {
  name: 'x', provider: 'AWS', resourceType: 'compute', region: 'ap-south-1',
  environment: 'development', status: 'running', owner: 'team-a', monthlyCost: 100, avgCpuUtilization: 50,
};

describe('analyzeResource', () => {
  test('healthy resource has no findings', () => {
    expect(analyzeResource(base)).toEqual({ findings: [], potentialSavings: 0 });
  });

  test('flags unattached resource as ORPHANED with 100% savings', () => {
    const res = analyzeResource({ ...base, resourceType: 'storage', status: 'unattached', avgCpuUtilization: null });
    expect(res.findings[0].code).toBe('ORPHANED');
    expect(res.potentialSavings).toBe(100);
  });

  test('flags running compute under 5% CPU as IDLE with 90% savings', () => {
    const res = analyzeResource({ ...base, avgCpuUtilization: 3 });
    expect(res.findings[0].code).toBe('IDLE');
    expect(res.potentialSavings).toBe(90);
  });

  test('flags 5-20% CPU as OVERSIZED with 50% savings', () => {
    const res = analyzeResource({ ...base, avgCpuUtilization: 12 });
    expect(res.findings[0].code).toBe('OVERSIZED');
    expect(res.potentialSavings).toBe(50);
  });

  test('boundary: exactly 5% is OVERSIZED, exactly 20% is healthy', () => {
    expect(analyzeResource({ ...base, avgCpuUtilization: 5 }).findings[0].code).toBe('OVERSIZED');
    expect(analyzeResource({ ...base, avgCpuUtilization: 20 }).findings).toHaveLength(0);
  });

  test('missing CPU metric never produces an idle finding', () => {
    expect(analyzeResource({ ...base, avgCpuUtilization: null }).findings).toHaveLength(0);
  });

  test('storage is not judged by CPU', () => {
    expect(analyzeResource({ ...base, resourceType: 'storage', avgCpuUtilization: 1 }).findings).toHaveLength(0);
  });

  test('missing owner adds NO_OWNER without savings', () => {
    const res = analyzeResource({ ...base, owner: '  ' });
    expect(res.findings).toEqual([expect.objectContaining({ code: 'NO_OWNER', savings: 0 })]);
    expect(res.potentialSavings).toBe(0);
  });

  test('production idle resource asks for confirmation instead of stopping', () => {
    const res = analyzeResource({ ...base, environment: 'production', avgCpuUtilization: 1 });
    expect(res.findings[0].message).toMatch(/confirm with the owner/i);
  });

  test('dismissed resources are ignored', () => {
    expect(analyzeResource({ ...base, avgCpuUtilization: 1, wasteDismissed: true }).findings).toHaveLength(0);
  });
});

describe('buildSummary', () => {
  const resources = [
    { ...base, _id: '1', name: 'a', monthlyCost: 100, avgCpuUtilization: 2 },
    { ...base, _id: '2', name: 'b', provider: 'Azure', monthlyCost: 300, avgCpuUtilization: 70 },
    { ...base, _id: '3', name: 'c', resourceType: 'storage', status: 'unattached', owner: '', monthlyCost: 50, avgCpuUtilization: null },
  ];

  test('aggregates cost, savings and waste percentage', () => {
    const s = buildSummary(resources);
    expect(s.totalResources).toBe(3);
    expect(s.totalMonthlyCost).toBe(450);
    expect(s.potentialSavings).toBe(140);
    expect(s.wastePercent).toBe(31.11);
    expect(s.flaggedResources).toBe(2);
    expect(s.costByProvider).toEqual({ AWS: 150, Azure: 300 });
    expect(s.findingsByCode).toEqual({ IDLE: 1, ORPHANED: 1, NO_OWNER: 1 });
  });

  test('topSavings is sorted descending', () => {
    const s = buildSummary(resources);
    expect(s.topSavings.map((t) => t.name)).toEqual(['a', 'c']);
  });

  test('handles empty inventory', () => {
    expect(buildSummary([])).toMatchObject({ totalResources: 0, wastePercent: 0, potentialSavings: 0 });
  });
});