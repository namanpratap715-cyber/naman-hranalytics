import { DatasetValidationReport, EXPECTED_COLUMNS, EmployeeRecord } from '../types/hr';

function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const JOB_LEVEL_ORDER = [
  'Junior',
  'Mid-Level',
  'Senior',
  'Lead',
  'Manager',
  'Director',
] as const;

const DEPARTMENTS = [
  { name: 'Engineering', weight: 0.25, baseRisk: 0.135, ctcMult: 1.24, otProb: 0.34 },
  { name: 'Sales', weight: 0.19, baseRisk: 0.225, ctcMult: 1.04, otProb: 0.42 },
  { name: 'Operations', weight: 0.15, baseRisk: 0.165, ctcMult: 0.88, otProb: 0.31 },
  { name: 'Customer Support', weight: 0.14, baseRisk: 0.21, ctcMult: 0.78, otProb: 0.38 },
  { name: 'Product', weight: 0.10, baseRisk: 0.12, ctcMult: 1.22, otProb: 0.28 },
  { name: 'Finance', weight: 0.09, baseRisk: 0.095, ctcMult: 1.08, otProb: 0.22 },
  { name: 'Human Resources', weight: 0.08, baseRisk: 0.105, ctcMult: 0.92, otProb: 0.18 },
];

const JOB_LEVELS = [
  { name: 'Junior', weight: 0.26, ctcRange: [4.5, 8.5] as [number, number], tenureRange: [0.3, 3.2] as [number, number], ageRange: [22, 29] as [number, number], riskMult: 1.48 },
  { name: 'Mid-Level', weight: 0.31, ctcRange: [8.5, 16.0] as [number, number], tenureRange: [1.0, 6.5] as [number, number], ageRange: [25, 36] as [number, number], riskMult: 1.15 },
  { name: 'Senior', weight: 0.22, ctcRange: [15.5, 26.0] as [number, number], tenureRange: [2.2, 10.5] as [number, number], ageRange: [29, 44] as [number, number], riskMult: 0.84 },
  { name: 'Lead', weight: 0.11, ctcRange: [23.0, 35.0] as [number, number], tenureRange: [3.5, 12.5] as [number, number], ageRange: [32, 48] as [number, number], riskMult: 0.74 },
  { name: 'Manager', weight: 0.07, ctcRange: [28.0, 44.0] as [number, number], tenureRange: [4.2, 15.0] as [number, number], ageRange: [35, 52] as [number, number], riskMult: 0.62 },
  { name: 'Director', weight: 0.03, ctcRange: [42.0, 68.0] as [number, number], tenureRange: [5.5, 18.0] as [number, number], ageRange: [40, 58] as [number, number], riskMult: 0.45 },
];

const LOCATIONS = [
  { name: 'Bengaluru', weight: 0.25, ctcMult: 1.08, riskMult: 1.16 },
  { name: 'Mumbai', weight: 0.19, ctcMult: 1.10, riskMult: 1.12 },
  { name: 'Hyderabad', weight: 0.18, ctcMult: 1.00, riskMult: 0.96 },
  { name: 'Pune', weight: 0.15, ctcMult: 0.96, riskMult: 0.92 },
  { name: 'Delhi NCR', weight: 0.14, ctcMult: 1.04, riskMult: 1.06 },
  { name: 'Chennai', weight: 0.09, ctcMult: 0.94, riskMult: 0.85 },
];

const WORK_MODES = [
  { name: 'On-site', weight: 0.42, riskMult: 1.24, commuteRange: [25, 85] as [number, number] },
  { name: 'Hybrid', weight: 0.38, riskMult: 0.94, commuteRange: [20, 65] as [number, number] },
  { name: 'Remote', weight: 0.20, riskMult: 0.78, commuteRange: [0, 5] as [number, number] },
];

const EXIT_REASONS = [
  { reason: 'Better Compensation', weight: 0.27 },
  { reason: 'Limited Career Growth', weight: 0.23 },
  { reason: 'Work-Life Balance', weight: 0.18 },
  { reason: 'Manager & Leadership Fit', weight: 0.13 },
  { reason: 'Relocation / Personal', weight: 0.09 },
  { reason: 'Role Mismatch', weight: 0.06 },
  { reason: 'Higher Studies', weight: 0.04 },
];

function pickWeighted<T extends { weight: number }>(items: T[], rand: () => number): T {
  const r = rand();
  let acc = 0;
  for (const item of items) {
    acc += item.weight;
    if (r <= acc) return item;
  }
  return items[items.length - 1];
}

function buildSampleDataset(count = 1200): EmployeeRecord[] {
  const rand = createRng(20261206);
  const records: EmployeeRecord[] = [];

  for (let i = 0; i < count; i++) {
    const dept = pickWeighted(DEPARTMENTS, rand);
    const level = pickWeighted(JOB_LEVELS, rand);
    const loc = pickWeighted(LOCATIONS, rand);
    const mode = pickWeighted(WORK_MODES, rand);

    const genderRoll = rand();
    const gender = genderRoll < 0.44 ? 'Female' : genderRoll < 0.98 ? 'Male' : 'Non-Binary';

    const age = Math.round(
      level.ageRange[0] + rand() * (level.ageRange[1] - level.ageRange[0])
    );

    const rawTenure =
      level.tenureRange[0] +
      Math.pow(rand(), 1.28) * (level.tenureRange[1] - level.tenureRange[0]);
    const tenureYears = Number(rawTenure.toFixed(1));

    const baseCtc =
      level.ctcRange[0] + rand() * (level.ctcRange[1] - level.ctcRange[0]);
    const annualCtcLakh = Number(
      (baseCtc * dept.ctcMult * loc.ctcMult * (1 + Math.min(tenureYears * 0.014, 0.16))).toFixed(1)
    );

    const commuteMinutes =
      mode.name === 'Remote'
        ? 0
        : Math.round(mode.commuteRange[0] + rand() * (mode.commuteRange[1] - mode.commuteRange[0]));

    const overtime = rand() < dept.otProb ? 'Yes' : 'No';

    // 1–5 rating scale
    const satRoll = rand() - (overtime === 'Yes' ? 0.1 : 0);
    const jobSatisfaction = satRoll < 0.12 ? 1 : satRoll < 0.30 ? 2 : satRoll < 0.62 ? 3 : satRoll < 0.86 ? 4 : 5;

    const wlbRoll = rand() - (overtime === 'Yes' ? 0.13 : 0) - (commuteMinutes > 60 ? 0.06 : 0);
    const workLifeBalance = wlbRoll < 0.11 ? 1 : wlbRoll < 0.29 ? 2 : wlbRoll < 0.61 ? 3 : wlbRoll < 0.86 ? 4 : 5;

    const mgrRoll = rand();
    const managerRating = mgrRoll < 0.10 ? 1 : mgrRoll < 0.26 ? 2 : mgrRoll < 0.60 ? 3 : mgrRoll < 0.86 ? 4 : 5;

    const perfRoll = rand();
    const performanceRating = perfRoll < 0.06 ? 2 : perfRoll < 0.56 ? 3 : perfRoll < 0.88 ? 4 : 5;

    const yearsSincePromotion = Number(
      Math.min(
        tenureYears,
        Math.pow(rand(), 1.45) * Math.min(tenureYears + 0.6, 6.5)
      ).toFixed(1)
    );

    const trainingHours = Math.round(8 + rand() * 52);

    // Attrition likelihood modeled from realistic HR drivers
    let prob = dept.baseRisk * level.riskMult * loc.riskMult * mode.riskMult;

    if (overtime === 'Yes') prob *= 1.72;
    else prob *= 0.74;

    if (jobSatisfaction <= 2) prob *= 1.68;
    else if (jobSatisfaction >= 4) prob *= 0.68;

    if (workLifeBalance <= 2) prob *= 1.42;
    else if (workLifeBalance >= 4) prob *= 0.78;

    if (managerRating <= 2) prob *= 1.48;

    if (tenureYears < 2) prob *= 1.45;
    else if (tenureYears < 4) prob *= 1.12;
    else if (tenureYears >= 8) prob *= 0.62;

    if (yearsSincePromotion >= 3.5) prob *= 1.34;
    if (commuteMinutes >= 60) prob *= 1.18;

    const attrition = rand() < Math.max(0.02, Math.min(0.75, prob)) ? 'Yes' : 'No';

    let exitDate: string | null = null;
    let exitType: string | null = null;
    let exitReason: string | null = null;

    if (attrition === 'Yes') {
      const monthIndex = Math.floor(rand() * 12) + 1;
      const day = Math.floor(rand() * 27) + 1;
      exitDate = `2025-${String(monthIndex).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      exitType = rand() < 0.86 ? 'Voluntary' : 'Involuntary';

      if (exitType === 'Involuntary') {
        exitReason = rand() < 0.6 ? 'Performance / Fit' : 'Role Restructuring';
      } else {
        // Weight exit reason realistically by employee's actual stress factors
        if (overtime === 'Yes' && workLifeBalance <= 2 && rand() < 0.55) {
          exitReason = 'Work-Life Balance';
        } else if (managerRating <= 2 && rand() < 0.5) {
          exitReason = 'Manager & Leadership Fit';
        } else if (yearsSincePromotion >= 3 && rand() < 0.5) {
          exitReason = 'Limited Career Growth';
        } else {
          exitReason = pickWeighted(EXIT_REASONS, rand).reason;
        }
      }
    }

    records.push({
      employeeId: `EMP-${String(1001 + i)}`,
      department: dept.name,
      jobLevel: level.name,
      location: loc.name,
      gender,
      age,
      tenureYears,
      annualCtcLakh,
      workMode: mode.name,
      commuteMinutes,
      overtime,
      jobSatisfaction,
      workLifeBalance,
      managerRating,
      performanceRating,
      yearsSincePromotion,
      trainingHours,
      attrition,
      exitDate,
      exitType,
      exitReason,
    });
  }

  return records;
}

export const SAMPLE_DATASET: EmployeeRecord[] = buildSampleDataset(1200);

export const SAMPLE_VALIDATION_REPORT: DatasetValidationReport = {
  fileName: 'TalentTrack Sample Preview Dataset (1,200 Employees)',
  uploadedAt: 'Sample Preview',
  isSample: true,
  totalRowsRead: SAMPLE_DATASET.length,
  validRecordCount: SAMPLE_DATASET.length,
  skippedEmptyRows: 0,
  detectedColumns: [...EXPECTED_COLUMNS],
  missingOptionalColumns: [],
  blankValuesHandled: 0,
  warnings: [],
};
