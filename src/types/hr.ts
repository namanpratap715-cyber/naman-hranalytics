export type AttritionStatus = 'Yes' | 'No';
export type OverTimeStatus = 'Yes' | 'No';
export type RiskTier = 'High' | 'Moderate' | 'Low';

export const EXPECTED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export type ExpectedColumnName = (typeof EXPECTED_COLUMNS)[number];

export interface EmployeeRecord {
  employeeId: string;
  department: string;
  jobLevel: string;
  location: string;
  gender: string | null;
  age: number | null;
  tenureYears: number | null;
  annualCtcLakh: number | null;
  workMode: string | null;
  commuteMinutes: number | null;
  overtime: OverTimeStatus | null;
  jobSatisfaction: number | null;
  workLifeBalance: number | null;
  managerRating: number | null;
  performanceRating: number | null;
  yearsSincePromotion: number | null;
  trainingHours: number | null;
  attrition: AttritionStatus;
  exitDate: string | null;
  exitType: string | null;
  exitReason: string | null;
}

export interface EmployeeRiskRecord extends EmployeeRecord {
  riskScore: number;
  riskTier: RiskTier;
  riskFactors: string[];
}

export interface DatasetValidationReport {
  fileName: string;
  uploadedAt: string;
  isSample: boolean;
  totalRowsRead: number;
  validRecordCount: number;
  skippedEmptyRows: number;
  detectedColumns: ExpectedColumnName[];
  missingOptionalColumns: ExpectedColumnName[];
  blankValuesHandled: number;
  warnings: string[];
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
}

export interface KPIMetrics {
  totalHeadcount: number;
  activeHeadcount: number;
  totalExits: number;
  attritionRate: number;
  retentionRate: number;
  denominatorDescription: string;
  avgTenureOfLeavers: number | null;
  avgTenureOfActive: number | null;
  leaversWithTenureCount: number;
  voluntaryExits: number;
  involuntaryExits: number;
  avgAnnualCtcLakh: number | null;
  avgJobSatisfaction: number | null;
  overtimeShare: number | null;
}

export interface SegmentMetric {
  name: string;
  total: number;
  active: number;
  exits: number;
  attritionRate: number;
  avgTenure: number | null;
  avgCtcLakh: number | null;
}

export interface ExitReasonMetric {
  reason: string;
  count: number;
  sharePct: number;
}

export interface MonthlyExitMetric {
  month: string;
  exits: number;
}

export interface ChartDataBundle {
  byDepartment: SegmentMetric[];
  byJobLevel: SegmentMetric[];
  byAgeGroup: SegmentMetric[];
  byWorkMode: SegmentMetric[];
  byExitReason: ExitReasonMetric[];
  byTenureGroup: SegmentMetric[];
  monthlyExits: MonthlyExitMetric[];
  hasAgeData: boolean;
  hasWorkModeData: boolean;
  hasExitReasonData: boolean;
  hasTenureData: boolean;
}

export interface StoryFindingCard {
  id: string;
  title: string;
  metricCallout: string;
  context: string;
  insight: string;
  action: string;
}

export interface KeyFindingItem {
  id: string;
  category: string;
  headline: string;
  evidence: string;
}

export interface HRRecommendationItem {
  id: string;
  priority: 'High Priority' | 'Medium Priority';
  focusArea: string;
  recommendation: string;
  supportingEvidence: string;
}

export interface ExecutiveSummaryData {
  workforceSituation: string;
  attritionPattern: string;
  topFinding: string;
  recommendedAction: string;
}

export interface BusinessStoryBundle {
  executiveSummary: ExecutiveSummaryData;
  storyCards: StoryFindingCard[];
  keyFindings: KeyFindingItem[];
  recommendations: HRRecommendationItem[];
}

export interface DriverComparison {
  metric: string;
  activeValue: string;
  leaverValue: string;
  deltaText: string;
  impactDirection: 'critical' | 'elevated' | 'neutral';
}

export interface MatrixCell {
  department: string;
  jobLevel: string;
  total: number;
  exits: number;
  attritionRate: number;
}

export interface AdvancedAnalytics {
  riskRecords: EmployeeRiskRecord[];
  highRiskCount: number;
  moderateRiskCount: number;
  lowRiskCount: number;
  driverComparisons: DriverComparison[];
  matrixDepartments: string[];
  matrixJobLevels: string[];
  matrixLookup: Record<string, MatrixCell>;
  overtimeMultiplier: number | null;
  earlyTenureShareOfExits: number | null;
  ratingScaleMax: number;
}

export type ActiveSection = 'overview' | 'charts' | 'story' | 'advanced' | 'data';
