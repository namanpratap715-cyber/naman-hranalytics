import { JOB_LEVEL_ORDER } from '../data/defaultDataset';
import {
  AdvancedAnalytics,
  BusinessStoryBundle,
  ChartDataBundle,
  DriverComparison,
  EmployeeRecord,
  EmployeeRiskRecord,
  ExecutiveSummaryData,
  ExitReasonMetric,
  FilterState,
  HRRecommendationItem,
  KPIMetrics,
  KeyFindingItem,
  MatrixCell,
  MonthlyExitMetric,
  RiskTier,
  SegmentMetric,
  StoryFindingCard,
} from '../types/hr';

function meanOf(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  return valid.reduce((sum, v) => sum + v, 0) / valid.length;
}

export function getFilterOptions(records: EmployeeRecord[]) {
  const deptSet = new Set<string>();
  const levelSet = new Set<string>();
  const locSet = new Set<string>();

  for (const r of records) {
    if (r.department) deptSet.add(r.department);
    if (r.jobLevel) levelSet.add(r.jobLevel);
    if (r.location) locSet.add(r.location);
  }

  const orderMap = new Map<string, number>(
    JOB_LEVEL_ORDER.map((lvl, idx) => [lvl.toLowerCase(), idx])
  );

  const departments = Array.from(deptSet).sort((a, b) => a.localeCompare(b));
  const locations = Array.from(locSet).sort((a, b) => a.localeCompare(b));
  const jobLevels = Array.from(levelSet).sort((a, b) => {
    const ia = orderMap.get(a.toLowerCase());
    const ib = orderMap.get(b.toLowerCase());
    if (ia !== undefined && ib !== undefined) return ia - ib;
    if (ia !== undefined) return -1;
    if (ib !== undefined) return 1;
    return a.localeCompare(b);
  });

  return { departments, jobLevels, locations };
}

export function filterEmployees(
  records: EmployeeRecord[],
  filters: FilterState
): EmployeeRecord[] {
  return records.filter((r) => {
    if (filters.department !== 'All' && r.department !== filters.department) return false;
    if (filters.jobLevel !== 'All' && r.jobLevel !== filters.jobLevel) return false;
    if (filters.location !== 'All' && r.location !== filters.location) return false;
    return true;
  });
}

export function calculateKPIs(records: EmployeeRecord[]): KPIMetrics {
  const totalHeadcount = records.length;
  if (totalHeadcount === 0) {
    return {
      totalHeadcount: 0,
      activeHeadcount: 0,
      totalExits: 0,
      attritionRate: 0,
      retentionRate: 0,
      denominatorDescription: 'Denominator: Total Headcount in active view (0 employees)',
      avgTenureOfLeavers: null,
      avgTenureOfActive: null,
      leaversWithTenureCount: 0,
      voluntaryExits: 0,
      involuntaryExits: 0,
      avgAnnualCtcLakh: null,
      avgJobSatisfaction: null,
      overtimeShare: null,
    };
  }

  const leavers = records.filter((r) => r.attrition === 'Yes');
  const active = records.filter((r) => r.attrition === 'No');

  const totalExits = leavers.length;
  const activeHeadcount = active.length;
  const attritionRate = (totalExits / totalHeadcount) * 100;
  const retentionRate = (activeHeadcount / totalHeadcount) * 100;

  const leaverTenures = leavers
    .map((r) => r.tenureYears)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const avgTenureOfLeavers =
    leaverTenures.length > 0
      ? leaverTenures.reduce((a, b) => a + b, 0) / leaverTenures.length
      : null;

  const avgTenureOfActive = meanOf(active.map((r) => r.tenureYears));
  const avgAnnualCtcLakh = meanOf(records.map((r) => r.annualCtcLakh));
  const avgJobSatisfaction = meanOf(records.map((r) => r.jobSatisfaction));

  const otKnown = records.filter((r) => r.overtime !== null);
  const overtimeShare =
    otKnown.length > 0
      ? (otKnown.filter((r) => r.overtime === 'Yes').length / otKnown.length) * 100
      : null;

  let voluntaryExits = 0;
  let involuntaryExits = 0;
  for (const l of leavers) {
    const et = (l.exitType ?? '').toLowerCase();
    if (et.includes('invol')) involuntaryExits++;
    else if (et.includes('vol')) voluntaryExits++;
  }

  return {
    totalHeadcount,
    activeHeadcount,
    totalExits,
    attritionRate,
    retentionRate,
    denominatorDescription: `Formula: ${totalExits.toLocaleString()} exits ÷ ${totalHeadcount.toLocaleString()} total headcount`,
    avgTenureOfLeavers,
    avgTenureOfActive,
    leaversWithTenureCount: leaverTenures.length,
    voluntaryExits,
    involuntaryExits,
    avgAnnualCtcLakh,
    avgJobSatisfaction,
    overtimeShare,
  };
}

function aggregateBySegment(
  records: EmployeeRecord[],
  keyFn: (r: EmployeeRecord) => string | null,
  orderedKeys?: string[]
): SegmentMetric[] {
  const map = new Map<
    string,
    {
      total: number;
      exits: number;
      tenureSum: number;
      tenureCount: number;
      ctcSum: number;
      ctcCount: number;
    }
  >();

  for (const r of records) {
    const key = keyFn(r);
    if (!key) continue;
    const current = map.get(key) ?? {
      total: 0,
      exits: 0,
      tenureSum: 0,
      tenureCount: 0,
      ctcSum: 0,
      ctcCount: 0,
    };
    current.total += 1;
    if (r.attrition === 'Yes') current.exits += 1;
    if (r.tenureYears !== null) {
      current.tenureSum += r.tenureYears;
      current.tenureCount += 1;
    }
    if (r.annualCtcLakh !== null) {
      current.ctcSum += r.annualCtcLakh;
      current.ctcCount += 1;
    }
    map.set(key, current);
  }

  const keys = orderedKeys
    ? orderedKeys.filter((k) => map.has(k))
    : Array.from(map.keys());

  const results: SegmentMetric[] = keys.map((name) => {
    const s = map.get(name)!;
    return {
      name,
      total: s.total,
      active: s.total - s.exits,
      exits: s.exits,
      attritionRate: s.total > 0 ? Number(((s.exits / s.total) * 100).toFixed(1)) : 0,
      avgTenure: s.tenureCount > 0 ? Number((s.tenureSum / s.tenureCount).toFixed(1)) : null,
      avgCtcLakh: s.ctcCount > 0 ? Number((s.ctcSum / s.ctcCount).toFixed(1)) : null,
    };
  });

  if (!orderedKeys) {
    results.sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);
  }

  return results;
}

const AGE_BANDS = ['Under 25', '25–30', '31–35', '36–40', '41–50', '51+'];
function getAgeBand(age: number | null): string | null {
  if (age === null) return null;
  if (age < 25) return 'Under 25';
  if (age <= 30) return '25–30';
  if (age <= 35) return '31–35';
  if (age <= 40) return '36–40';
  if (age <= 50) return '41–50';
  return '51+';
}

const TENURE_BANDS = ['< 1 Yr', '1–2 Yrs', '3–5 Yrs', '6–9 Yrs', '10+ Yrs'];
function getTenureBand(tenure: number | null): string | null {
  if (tenure === null) return null;
  if (tenure < 1) return '< 1 Yr';
  if (tenure < 3) return '1–2 Yrs';
  if (tenure < 6) return '3–5 Yrs';
  if (tenure < 10) return '6–9 Yrs';
  return '10+ Yrs';
}

export function buildChartData(records: EmployeeRecord[]): ChartDataBundle {
  const { jobLevels } = getFilterOptions(records);

  const byDepartment = aggregateBySegment(records, (r) => r.department);
  const byJobLevel = aggregateBySegment(records, (r) => r.jobLevel, jobLevels);
  const byAgeGroup = aggregateBySegment(records, (r) => getAgeBand(r.age), AGE_BANDS);
  const byWorkMode = aggregateBySegment(records, (r) => r.workMode);
  const byTenureGroup = aggregateBySegment(
    records,
    (r) => getTenureBand(r.tenureYears),
    TENURE_BANDS
  );

  // Exit Reasons Analysis (strictly from leavers with a non-empty Exit_Reason)
  const reasonCounts = new Map<string, number>();
  let totalReasonedExits = 0;
  for (const r of records) {
    if (r.attrition !== 'Yes') continue;
    if (r.exitReason && r.exitReason.trim() !== '') {
      const reason = r.exitReason.trim();
      reasonCounts.set(reason, (reasonCounts.get(reason) ?? 0) + 1);
      totalReasonedExits += 1;
    }
  }

  const byExitReason: ExitReasonMetric[] = Array.from(reasonCounts.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      sharePct:
        totalReasonedExits > 0
          ? Number(((count / totalReasonedExits) * 100).toFixed(1))
          : 0,
    }))
    .sort((a, b) => b.count - a.count);

  // Monthly Exits from Exit_Date (YYYY-MM)
  const monthMap = new Map<string, number>();
  for (const r of records) {
    if (r.attrition !== 'Yes' || !r.exitDate) continue;
    const match = r.exitDate.match(/^(\d{4})-(\d{2})/);
    if (match) {
      const key = `${match[1]}-${match[2]}`;
      monthMap.set(key, (monthMap.get(key) ?? 0) + 1);
    }
  }
  const monthlyExits: MonthlyExitMetric[] = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, exits]) => ({ month, exits }));

  return {
    byDepartment,
    byJobLevel,
    byAgeGroup,
    byWorkMode,
    byExitReason,
    byTenureGroup,
    monthlyExits,
    hasAgeData: byAgeGroup.length > 0,
    hasWorkModeData: byWorkMode.length > 0,
    hasExitReasonData: byExitReason.length > 0,
    hasTenureData: byTenureGroup.length > 0,
  };
}

export function calculateAdvancedAnalytics(
  records: EmployeeRecord[],
  charts: ChartDataBundle
): AdvancedAnalytics {
  const ratingMaxRaw = Math.max(
    ...records.flatMap((r) => [
      r.jobSatisfaction ?? 0,
      r.workLifeBalance ?? 0,
      r.managerRating ?? 0,
      r.performanceRating ?? 0,
    ]),
    0
  );
  const ratingScaleMax = ratingMaxRaw > 4 ? 5 : 4;
  const lowRatingCutoff = ratingScaleMax >= 5 ? 2 : 2;

  const deptRateMap = new Map<string, number>();
  for (const d of charts.byDepartment) deptRateMap.set(d.name, d.attritionRate);

  const levelCtcMap = new Map<string, number>();
  for (const l of charts.byJobLevel) {
    if (l.avgCtcLakh !== null) levelCtcMap.set(l.name, l.avgCtcLakh);
  }

  const riskRecords: EmployeeRiskRecord[] = records.map((r) => {
    let score = 15;
    const factors: string[] = [];

    if (r.overtime === 'Yes') {
      score += 22;
      factors.push('Overtime Workload');
    }
    if (r.jobSatisfaction !== null && r.jobSatisfaction <= lowRatingCutoff) {
      score += 22;
      factors.push(`Low Job Satisfaction (${r.jobSatisfaction}/${ratingScaleMax})`);
    }
    if (r.workLifeBalance !== null && r.workLifeBalance <= lowRatingCutoff) {
      score += 15;
      factors.push(`Low Work-Life Balance (${r.workLifeBalance}/${ratingScaleMax})`);
    }
    if (r.managerRating !== null && r.managerRating <= lowRatingCutoff) {
      score += 14;
      factors.push(`Low Manager Rating (${r.managerRating}/${ratingScaleMax})`);
    }
    if (r.tenureYears !== null && r.tenureYears < 2) {
      score += 14;
      factors.push('Early Tenure (<2 yrs)');
    } else if (r.tenureYears !== null && r.tenureYears >= 8) {
      score -= 8;
    }
    if (r.yearsSincePromotion !== null && r.yearsSincePromotion >= 3.5) {
      score += 12;
      factors.push(`Promotion Lag (${r.yearsSincePromotion} yrs)`);
    }
    if (r.commuteMinutes !== null && r.commuteMinutes >= 60) {
      score += 8;
      factors.push(`Long Commute (${r.commuteMinutes} min)`);
    }
    const peerCtc = levelCtcMap.get(r.jobLevel);
    if (peerCtc && r.annualCtcLakh !== null && r.annualCtcLakh < peerCtc * 0.85) {
      score += 10;
      factors.push('Below-Band CTC');
    }
    const deptRate = deptRateMap.get(r.department) ?? 0;
    if (deptRate >= 18) {
      score += 8;
      factors.push(`Elevated Dept Attrition (${r.department})`);
    }

    const clamped = Math.max(5, Math.min(98, Math.round(score)));
    const riskTier: RiskTier = clamped >= 65 ? 'High' : clamped >= 40 ? 'Moderate' : 'Low';

    return {
      ...r,
      riskScore: clamped,
      riskTier,
      riskFactors: factors.length > 0 ? factors : ['Low Risk Profile'],
    };
  });

  const activeRisk = riskRecords.filter((r) => r.attrition === 'No');
  const highRiskCount = activeRisk.filter((r) => r.riskTier === 'High').length;
  const moderateRiskCount = activeRisk.filter((r) => r.riskTier === 'Moderate').length;
  const lowRiskCount = activeRisk.filter((r) => r.riskTier === 'Low').length;

  // Active vs Leaver statistical comparisons (strictly for columns present in data)
  const active = records.filter((r) => r.attrition === 'No');
  const leavers = records.filter((r) => r.attrition === 'Yes');

  const driverComparisons: DriverComparison[] = [];

  // Overtime
  const activeOtKnown = active.filter((r) => r.overtime !== null);
  const leaverOtKnown = leavers.filter((r) => r.overtime !== null);
  let overtimeMultiplier: number | null = null;
  if (activeOtKnown.length > 0 && leaverOtKnown.length > 0) {
    const activeOtPct =
      (activeOtKnown.filter((r) => r.overtime === 'Yes').length / activeOtKnown.length) * 100;
    const leaverOtPct =
      (leaverOtKnown.filter((r) => r.overtime === 'Yes').length / leaverOtKnown.length) * 100;
    const diff = leaverOtPct - activeOtPct;

    const otYes = records.filter((r) => r.overtime === 'Yes');
    const otNo = records.filter((r) => r.overtime === 'No');
    const otYesRate = otYes.length > 0 ? (otYes.filter((r) => r.attrition === 'Yes').length / otYes.length) * 100 : 0;
    const otNoRate = otNo.length > 0 ? (otNo.filter((r) => r.attrition === 'Yes').length / otNo.length) * 100 : 0;
    if (otNoRate > 0) overtimeMultiplier = otYesRate / otNoRate;

    driverComparisons.push({
      metric: 'Overtime Prevalence',
      activeValue: `${activeOtPct.toFixed(1)}%`,
      leaverValue: `${leaverOtPct.toFixed(1)}%`,
      deltaText: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} pp`,
      impactDirection: diff >= 10 ? 'critical' : diff >= 4 ? 'elevated' : 'neutral',
    });
  }

  const pushNumericDriver = (
    label: string,
    accessor: (r: EmployeeRecord) => number | null,
    unit: string,
    decimals: number,
    lowerInLeaversIsBad: boolean,
    criticalThreshold: number
  ) => {
    const aMean = meanOf(active.map(accessor));
    const lMean = meanOf(leavers.map(accessor));
    if (aMean === null || lMean === null) return;
    const diff = lMean - aMean;
    const isAdverse = lowerInLeaversIsBad ? diff < 0 : diff > 0;
    const absDiff = Math.abs(diff);

    driverComparisons.push({
      metric: label,
      activeValue: `${aMean.toFixed(decimals)}${unit}`,
      leaverValue: `${lMean.toFixed(decimals)}${unit}`,
      deltaText: `${diff >= 0 ? '+' : ''}${diff.toFixed(decimals)}${unit}`,
      impactDirection:
        isAdverse && absDiff >= criticalThreshold
          ? 'critical'
          : isAdverse && absDiff >= criticalThreshold * 0.45
          ? 'elevated'
          : 'neutral',
    });
  };

  pushNumericDriver('Tenure (Years)', (r) => r.tenureYears, ' yrs', 1, true, 1.0);
  pushNumericDriver('Annual CTC (Lakh)', (r) => r.annualCtcLakh, ' L', 1, true, 1.8);
  pushNumericDriver(`Job Satisfaction (1–${ratingScaleMax})`, (r) => r.jobSatisfaction, '', 2, true, 0.35);
  pushNumericDriver(`Work-Life Balance (1–${ratingScaleMax})`, (r) => r.workLifeBalance, '', 2, true, 0.3);
  pushNumericDriver(`Manager Rating (1–${ratingScaleMax})`, (r) => r.managerRating, '', 2, true, 0.3);
  pushNumericDriver('Years Since Promotion', (r) => r.yearsSincePromotion, ' yrs', 1, false, 0.4);
  pushNumericDriver('Commute Time', (r) => r.commuteMinutes, ' min', 0, false, 6);
  pushNumericDriver('Training Hours', (r) => r.trainingHours, ' hrs', 1, true, 4);

  const leaversWithTenure = leavers.filter((r) => r.tenureYears !== null);
  const earlyTenureShareOfExits =
    leaversWithTenure.length > 0
      ? (leaversWithTenure.filter((r) => (r.tenureYears ?? 99) < 3).length /
          leaversWithTenure.length) *
        100
      : null;

  // Department x Job Level Matrix
  const matrixDepartments = charts.byDepartment.map((d) => d.name);
  const matrixJobLevels = charts.byJobLevel.map((l) => l.name);
  const matrixLookup: Record<string, MatrixCell> = {};

  for (const r of records) {
    const key = `${r.department}__${r.jobLevel}`;
    const cell = matrixLookup[key] ?? {
      department: r.department,
      jobLevel: r.jobLevel,
      total: 0,
      exits: 0,
      attritionRate: 0,
    };
    cell.total += 1;
    if (r.attrition === 'Yes') cell.exits += 1;
    matrixLookup[key] = cell;
  }

  for (const cell of Object.values(matrixLookup)) {
    cell.attritionRate =
      cell.total > 0 ? Number(((cell.exits / cell.total) * 100).toFixed(1)) : 0;
  }

  return {
    riskRecords: riskRecords.sort((a, b) => b.riskScore - a.riskScore),
    highRiskCount,
    moderateRiskCount,
    lowRiskCount,
    driverComparisons,
    matrixDepartments,
    matrixJobLevels,
    matrixLookup,
    overtimeMultiplier,
    earlyTenureShareOfExits,
    ratingScaleMax,
  };
}

export function buildBusinessStory(
  records: EmployeeRecord[],
  kpis: KPIMetrics,
  charts: ChartDataBundle,
  advanced: AdvancedAnalytics,
  filters: FilterState
): BusinessStoryBundle {
  if (records.length === 0) {
    return {
      executiveSummary: {
        workforceSituation: 'No employee records match the current filter selection.',
        attritionPattern: 'Adjust Department, Job Level, or Location filters to calculate attrition rates.',
        topFinding: 'Awaiting matching workforce data.',
        recommendedAction: 'Reset filters or upload a valid Excel/CSV dataset.',
      },
      storyCards: [],
      keyFindings: [],
      recommendations: [],
    };
  }

  const scopeParts: string[] = [];
  if (filters.department !== 'All') scopeParts.push(`${filters.department} department`);
  if (filters.jobLevel !== 'All') scopeParts.push(`${filters.jobLevel} level`);
  if (filters.location !== 'All') scopeParts.push(`${filters.location} location`);
  const scopeLabel =
    scopeParts.length > 0 ? scopeParts.join(', ') : 'entire organization';

  const topDept = charts.byDepartment[0];
  const lowestDept = charts.byDepartment[charts.byDepartment.length - 1];
  const topLevel = [...charts.byJobLevel].sort(
    (a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits
  )[0];
  const topAge = [...charts.byAgeGroup].sort(
    (a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits
  )[0];
  const topWorkMode = [...charts.byWorkMode].sort(
    (a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits
  )[0];
  const lowestWorkMode = [...charts.byWorkMode].sort(
    (a, b) => a.attritionRate - b.attritionRate
  )[0];
  const topTenure = [...charts.byTenureGroup].sort(
    (a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits
  )[0];
  const topExitReason = charts.byExitReason[0];
  const secondExitReason = charts.byExitReason[1];

  const active = records.filter((r) => r.attrition === 'No');
  const leavers = records.filter((r) => r.attrition === 'Yes');

  const activeSat = meanOf(active.map((r) => r.jobSatisfaction));
  const leaverSat = meanOf(leavers.map((r) => r.jobSatisfaction));
  const activeWlb = meanOf(active.map((r) => r.workLifeBalance));
  const leaverWlb = meanOf(leavers.map((r) => r.workLifeBalance));
  const activeMgr = meanOf(active.map((r) => r.managerRating));
  const leaverMgr = meanOf(leavers.map((r) => r.managerRating));
  const activePromo = meanOf(active.map((r) => r.yearsSincePromotion));
  const leaverPromo = meanOf(leavers.map((r) => r.yearsSincePromotion));
  const activeCtc = meanOf(active.map((r) => r.annualCtcLakh));
  const leaverCtc = meanOf(leavers.map((r) => r.annualCtcLakh));

  const storyCards: StoryFindingCard[] = [];
  const keyFindings: KeyFindingItem[] = [];
  const recommendations: HRRecommendationItem[] = [];

  // Story 1: Departmental & Job Level Concentration
  if (topDept && kpis.totalExits > 0) {
    const deptGap =
      lowestDept && lowestDept.name !== topDept.name
        ? ` — ${(topDept.attritionRate - lowestDept.attritionRate).toFixed(1)} percentage points higher than ${lowestDept.name} (${lowestDept.attritionRate.toFixed(1)}%)`
        : '';

    storyCards.push({
      id: 'dept-level',
      title: 'Department & Job Level Concentration',
      metricCallout: `${topDept.name}: ${topDept.attritionRate.toFixed(1)}% attrition (${topDept.exits} exits)`,
      context: `Across the ${scopeLabel} (${kpis.totalHeadcount.toLocaleString()} employees), overall attrition is ${kpis.attritionRate.toFixed(1)}% (${kpis.totalExits.toLocaleString()} exits). Turnover varies significantly across organizational units and career bands.`,
      insight: `${topDept.name} records the highest attrition rate at ${topDept.attritionRate.toFixed(1)}% (${topDept.exits} of ${topDept.total} staff)${deptGap}.${
        topLevel
          ? ` By hierarchy, ${topLevel.name} roles experience the steepest attrition at ${topLevel.attritionRate.toFixed(1)}% (${topLevel.exits} exits).`
          : ''
      }`,
      action: `Conduct targeted retention reviews and stay-interviews specifically within ${topDept.name}${
        topLevel ? ` and ${topLevel.name} cohorts` : ''
      } rather than applying uniform company-wide interventions.`,
    });

    keyFindings.push({
      id: 'kf-dept',
      category: 'Department & Level',
      headline: `${topDept.name} leads departmental exits at ${topDept.attritionRate.toFixed(1)}%`,
      evidence: `${topDept.exits} exits out of ${topDept.total} employees${
        topLevel ? `; ${topLevel.name} is the highest-attrition job level (${topLevel.attritionRate.toFixed(1)}%)` : ''
      }.`,
    });

    recommendations.push({
      id: 'rec-dept',
      priority: 'High Priority',
      focusArea: `${topDept.name} Retention Strategy`,
      recommendation: `Launch a focused 90-day retention audit and quarterly stay-interview cadence in ${topDept.name}${
        topLevel ? ` prioritizing ${topLevel.name} employees` : ''
      }.`,
      supportingEvidence: `${topDept.name} attrition (${topDept.attritionRate.toFixed(1)}%) exceeds the filtered workforce average (${kpis.attritionRate.toFixed(1)}%) by ${(topDept.attritionRate - kpis.attritionRate).toFixed(1)} pp.`,
    });
  }

  // Story 2: Tenure Profile & Exit Reasons
  if (kpis.avgTenureOfLeavers !== null && topTenure && kpis.totalExits > 0) {
    const tenureGapNote =
      kpis.avgTenureOfActive !== null
        ? ` compared with ${kpis.avgTenureOfActive.toFixed(1)} years among active employees`
        : '';

    const reasonText = topExitReason
      ? ` The most frequently reported exit reason is "${topExitReason.reason}" (${topExitReason.count} exits, ${topExitReason.sharePct.toFixed(1)}% of recorded exit reasons)${
          secondExitReason
            ? `, followed by "${secondExitReason.reason}" (${secondExitReason.sharePct.toFixed(1)}%)`
            : ''
        }.`
      : '';

    storyCards.push({
      id: 'tenure-reasons',
      title: 'Tenure Vulnerability & Primary Exit Reasons',
      metricCallout: `Leaver Avg Tenure: ${kpis.avgTenureOfLeavers.toFixed(1)} yrs`,
      context: `Employees departing from the ${scopeLabel} leave after an average tenure of ${kpis.avgTenureOfLeavers.toFixed(1)} years${tenureGapNote}. Understanding when and why exits occur helps HR intervene before disengagement escalates.`,
      insight: `The ${topTenure.name} tenure group exhibits the highest turnover at ${topTenure.attritionRate.toFixed(1)}% (${topTenure.exits} exits)${
        advanced.earlyTenureShareOfExits !== null
          ? `, and ${advanced.earlyTenureShareOfExits.toFixed(0)}% of all leavers depart with under 3 years of tenure`
          : ''
      }.${reasonText}`,
      action:
        topExitReason && topExitReason.reason.toLowerCase().includes('comp')
          ? `Benchmark compensation bands for ${topTenure.name} employees and address pay progression gaps identified in exit feedback, while strengthening onboarding milestones.`
          : `Strengthen structured onboarding, 6- and 12-month career path check-ins for ${topTenure.name} employees, and address "${topExitReason?.reason ?? 'top exit drivers'}" directly in retention reviews.`,
    });

    keyFindings.push({
      id: 'kf-tenure',
      category: 'Tenure & Exit Reasons',
      headline: `Leavers average ${kpis.avgTenureOfLeavers.toFixed(1)} years of tenure; peak exits in ${topTenure.name} (${topTenure.attritionRate.toFixed(1)}%)`,
      evidence: topExitReason
        ? `Top reported exit reason is ${topExitReason.reason} (${topExitReason.count} exits, ${topExitReason.sharePct.toFixed(1)}%).`
        : `${topTenure.exits} of ${topTenure.total} employees in the ${topTenure.name} band exited.`,
    });
  }

  // Story 3: Work Mode & Demographic Pattern (Age / Work Mode)
  if (topWorkMode && lowestWorkMode && topWorkMode.name !== lowestWorkMode.name && kpis.totalExits > 0) {
    const modeDiff = topWorkMode.attritionRate - lowestWorkMode.attritionRate;
    if (modeDiff >= 1.5) {
      storyCards.push({
        id: 'work-mode-age',
        title: 'Work Arrangement & Age Cohort Dynamics',
        metricCallout: `${topWorkMode.name}: ${topWorkMode.attritionRate.toFixed(1)}% vs ${lowestWorkMode.name}: ${lowestWorkMode.attritionRate.toFixed(1)}%`,
        context: `Work arrangement flexibility and demographic expectations shape employee retention across office locations.${
          topAge
            ? ` Among age groups, the ${topAge.name} cohort records the highest attrition at ${topAge.attritionRate.toFixed(1)}%.`
            : ''
        }`,
        insight: `${topWorkMode.name} employees show ${modeDiff.toFixed(1)} percentage points higher attrition than ${lowestWorkMode.name} peers (${topWorkMode.attritionRate.toFixed(1)}% vs ${lowestWorkMode.attritionRate.toFixed(1)}%), indicating that work-mode rigidity or commute friction is materially influencing exit decisions.`,
        action: `Evaluate flexible or hybrid scheduling options for ${topWorkMode.name} roles where operational constraints allow, and tailor career-mobility programs for the ${topAge?.name ?? 'highest-attrition age'} workforce segment.`,
      });

      keyFindings.push({
        id: 'kf-workmode',
        category: 'Work Mode & Age',
        headline: `${topWorkMode.name} staff leave at ${topWorkMode.attritionRate.toFixed(1)}% vs ${lowestWorkMode.attritionRate.toFixed(1)}% for ${lowestWorkMode.name}`,
        evidence: `${topWorkMode.exits} of ${topWorkMode.total} ${topWorkMode.name} employees departed${
          topAge ? `; ${topAge.name} age band shows ${topAge.attritionRate.toFixed(1)}% attrition` : ''
        }.`,
      });

      recommendations.push({
        id: 'rec-workmode',
        priority: modeDiff >= 4 ? 'High Priority' : 'Medium Priority',
        focusArea: 'Work Mode Flexibility',
        recommendation: `Pilot expanded hybrid flexibility or commute support for eligible ${topWorkMode.name} teams.`,
        supportingEvidence: `${topWorkMode.name} attrition (${topWorkMode.attritionRate.toFixed(1)}%) is ${modeDiff.toFixed(1)} pp higher than ${lowestWorkMode.name} (${lowestWorkMode.attritionRate.toFixed(1)}%).`,
      });
    }
  }

  // Story 4: Overtime, Satisfaction, Work-Life Balance, Manager & Promotion Drivers (strictly data-backed)
  const otSupported = advanced.overtimeMultiplier !== null && advanced.overtimeMultiplier >= 1.25;
  const satSupported = activeSat !== null && leaverSat !== null && activeSat - leaverSat >= 0.2;
  const wlbSupported = activeWlb !== null && leaverWlb !== null && activeWlb - leaverWlb >= 0.15;
  const mgrSupported = activeMgr !== null && leaverMgr !== null && activeMgr - leaverMgr >= 0.15;
  const promoSupported = activePromo !== null && leaverPromo !== null && leaverPromo - activePromo >= 0.25;
  const ctcSupported = activeCtc !== null && leaverCtc !== null && activeCtc - leaverCtc >= 1.0;

  if (otSupported || satSupported || wlbSupported || mgrSupported) {
    const signals: string[] = [];
    if (otSupported && advanced.overtimeMultiplier !== null) {
      signals.push(`employees working overtime leave at ${advanced.overtimeMultiplier.toFixed(1)}x the rate of non-overtime peers`);
    }
    if (satSupported && activeSat !== null && leaverSat !== null) {
      signals.push(`leavers report lower job satisfaction (${leaverSat.toFixed(2)} vs ${activeSat.toFixed(2)} for active staff)`);
    }
    if (wlbSupported && activeWlb !== null && leaverWlb !== null) {
      signals.push(`lower work-life balance (${leaverWlb.toFixed(2)} vs ${activeWlb.toFixed(2)})`);
    }
    if (mgrSupported && activeMgr !== null && leaverMgr !== null) {
      signals.push(`lower manager ratings (${leaverMgr.toFixed(2)} vs ${activeMgr.toFixed(2)})`);
    }

    storyCards.push({
      id: 'workload-engagement',
      title: 'Workload, Satisfaction & Manager Experience',
      metricCallout: otSupported && advanced.overtimeMultiplier !== null
        ? `Overtime Risk: ${advanced.overtimeMultiplier.toFixed(1)}x higher attrition`
        : `Engagement Gap Detected`,
      context: `Beyond demographics and pay, day-to-day workload, work-life balance, and direct manager effectiveness strongly shape whether employees stay or look externally.`,
      insight: `The uploaded dataset confirms clear workplace experience gaps: ${signals.join('; ')}.`,
      action: `Monitor overtime concentration by team, initiate workload rebalancing where sustained overtime coincides with low satisfaction, and strengthen manager coaching and two-way feedback check-ins.`,
    });

    if (otSupported && advanced.overtimeMultiplier !== null) {
      keyFindings.push({
        id: 'kf-overtime',
        category: 'Workload & Overtime',
        headline: `Overtime increases attrition risk by ${advanced.overtimeMultiplier.toFixed(1)}x`,
        evidence: `Sustained overtime strongly separates departed employees from retained staff across the filtered dataset.`,
      });
      recommendations.push({
        id: 'rec-overtime',
        priority: 'High Priority',
        focusArea: 'Overtime & Workload Distribution',
        recommendation: 'Review overtime allocation, set team overtime thresholds, and rebalance staffing in high-overtime units.',
        supportingEvidence: `Employees logging overtime depart at ${advanced.overtimeMultiplier.toFixed(1)}x the rate of employees without overtime.`,
      });
    }

    if ((satSupported || wlbSupported) && activeSat !== null && leaverSat !== null) {
      recommendations.push({
        id: 'rec-satisfaction',
        priority: 'High Priority',
        focusArea: 'Employee Satisfaction & Work-Life Balance',
        recommendation: 'Investigate drivers of low job satisfaction and work-life balance through pulse surveys and targeted action plans.',
        supportingEvidence: `Departed employees scored lower on job satisfaction (${leaverSat.toFixed(2)} vs ${activeSat.toFixed(2)})${
          wlbSupported && activeWlb !== null && leaverWlb !== null
            ? ` and work-life balance (${leaverWlb.toFixed(2)} vs ${activeWlb.toFixed(2)})`
            : ''
        }.`,
      });
    }

    if (mgrSupported && activeMgr !== null && leaverMgr !== null) {
      recommendations.push({
        id: 'rec-manager',
        priority: 'Medium Priority',
        focusArea: 'Manager Engagement & Feedback',
        recommendation: 'Introduce manager enablement coaching and structured 1:1 feedback check-ins in teams with lower manager ratings.',
        supportingEvidence: `Leavers recorded an average manager rating of ${leaverMgr.toFixed(2)} compared with ${activeMgr.toFixed(2)} among active employees.`,
      });
    }
  }

  if (promoSupported && activePromo !== null && leaverPromo !== null) {
    keyFindings.push({
      id: 'kf-promo',
      category: 'Career Progression',
      headline: `Leavers waited longer since their last promotion (${leaverPromo.toFixed(1)} vs ${activePromo.toFixed(1)} yrs)`,
      evidence: `Longer promotion intervals correlate with elevated exit likelihood in this workforce cohort.`,
    });
    recommendations.push({
      id: 'rec-promo',
      priority: 'Medium Priority',
      focusArea: 'Promotion & Career Development',
      recommendation: 'Clarify promotion criteria, establish transparent career ladders, and review high performers overdue for advancement.',
      supportingEvidence: `Leavers averaged ${leaverPromo.toFixed(1)} years since promotion versus ${activePromo.toFixed(1)} years for active staff.`,
    });
  }

  if (ctcSupported && activeCtc !== null && leaverCtc !== null) {
    recommendations.push({
      id: 'rec-ctc',
      priority: topExitReason?.reason.toLowerCase().includes('comp') ? 'High Priority' : 'Medium Priority',
      focusArea: 'Compensation Competitiveness',
      recommendation: 'Conduct a targeted salary market-benchmarking review for roles where departed staff earned below peer averages.',
      supportingEvidence: `Leavers averaged ₹${leaverCtc.toFixed(1)}L annual CTC compared with ₹${activeCtc.toFixed(1)}L among active employees.`,
    });
  }

  // Executive Summary dynamically assembled from actual dataset + filters
  const topDriverSentence = otSupported && advanced.overtimeMultiplier !== null
    ? `Overtime is a primary accelerator (${advanced.overtimeMultiplier.toFixed(1)}x higher attrition), while ${topDept?.name ?? 'leading'} department (${topDept?.attritionRate.toFixed(1) ?? '0.0'}%) and ${topTenure?.name ?? 'early'} tenure (${topTenure?.attritionRate.toFixed(1) ?? '0.0'}%) carry the highest turnover concentration.`
    : `${topDept?.name ?? 'The highest-attrition'} department leads turnover at ${topDept?.attritionRate.toFixed(1) ?? '0.0'}%${
        topExitReason
          ? `, with "${topExitReason.reason}" cited in ${topExitReason.sharePct.toFixed(1)}% of exits`
          : ''
      }.`;

  const primaryActionSentence = recommendations[0]
    ? `${recommendations[0].recommendation}${
        recommendations[1] ? ` In parallel, ${recommendations[1].recommendation.charAt(0).toLowerCase()}${recommendations[1].recommendation.slice(1)}` : ''
      }`
    : 'Continue monitoring departmental turnover and employee engagement indicators quarterly.';

  const executiveSummary: ExecutiveSummaryData = {
    workforceSituation: `TalentTrack is evaluating ${kpis.totalHeadcount.toLocaleString()} employees across the ${scopeLabel} (${kpis.activeHeadcount.toLocaleString()} active, ${kpis.totalExits.toLocaleString()} exits).${
      kpis.avgTenureOfLeavers !== null
        ? ` Employees who left averaged ${kpis.avgTenureOfLeavers.toFixed(1)} years of tenure.`
        : ''
    }`,
    attritionPattern: `Overall attrition stands at ${kpis.attritionRate.toFixed(1)}% (${kpis.totalExits.toLocaleString()} exits ÷ ${kpis.totalHeadcount.toLocaleString()} total headcount).${
      kpis.voluntaryExits + kpis.involuntaryExits > 0
        ? ` Voluntary exits account for ${((kpis.voluntaryExits / Math.max(kpis.totalExits, 1)) * 100).toFixed(0)}% of recorded departures.`
        : ''
    }`,
    topFinding: topDriverSentence,
    recommendedAction: primaryActionSentence,
  };

  return {
    executiveSummary,
    storyCards,
    keyFindings,
    recommendations,
  };
}
