import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  DatasetValidationReport,
  EXPECTED_COLUMNS,
  EmployeeRecord,
  EmployeeRiskRecord,
  ExpectedColumnName,
  FilterState,
} from '../types/hr';

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

const COLUMN_ALIASES: Record<ExpectedColumnName, string[]> = {
  Employee_ID: ['Employee_ID', 'EmployeeID', 'Emp_ID', 'EmpID', 'EmployeeNumber', 'ID'],
  Department: ['Department', 'Dept', 'Division', 'Business_Unit'],
  Job_Level: ['Job_Level', 'JobLevel', 'Level', 'Seniority', 'Grade', 'Band'],
  Location: ['Location', 'Office', 'City', 'Site', 'Branch', 'Region'],
  Gender: ['Gender', 'Sex'],
  Age: ['Age', 'Employee_Age', 'EmployeeAge'],
  Tenure_Years: ['Tenure_Years', 'TenureYears', 'Tenure', 'YearsAtCompany', 'Years_At_Company', 'YearsOfService'],
  Annual_CTC_Lakh: ['Annual_CTC_Lakh', 'AnnualCTCLakh', 'Annual_CTC', 'CTC_Lakh', 'CTC', 'AnnualSalary', 'Salary'],
  Work_Mode: ['Work_Mode', 'WorkMode', 'WorkArrangement', 'Work_Arrangement', 'Mode'],
  Commute_Minutes: ['Commute_Minutes', 'CommuteMinutes', 'Commute', 'Commute_Time', 'CommuteTime'],
  Overtime: ['Overtime', 'OverTime', 'Over_Time', 'OT', 'Works_Overtime'],
  Job_Satisfaction: ['Job_Satisfaction', 'JobSatisfaction', 'Satisfaction', 'Engagement'],
  Work_Life_Balance: ['Work_Life_Balance', 'WorkLifeBalance', 'WLB'],
  Manager_Rating: ['Manager_Rating', 'ManagerRating', 'Mgr_Rating', 'ManagerScore'],
  Performance_Rating: ['Performance_Rating', 'PerformanceRating', 'Performance', 'Perf_Rating'],
  Years_Since_Promotion: ['Years_Since_Promotion', 'YearsSincePromotion', 'YearsSinceLastPromotion', 'Promotion_Lag'],
  Training_Hours: ['Training_Hours', 'TrainingHours', 'Training', 'Learning_Hours'],
  Attrition: ['Attrition', 'Exited', 'Left', 'Turnover', 'Is_Attrited', 'Employee_Status'],
  Exit_Date: ['Exit_Date', 'ExitDate', 'Termination_Date', 'Leave_Date', 'Separation_Date', 'ExitMonth'],
  Exit_Type: ['Exit_Type', 'ExitType', 'Separation_Type', 'Attrition_Type'],
  Exit_Reason: ['Exit_Reason', 'ExitReason', 'Reason_For_Leaving', 'Leave_Reason', 'Attrition_Reason'],
};

const REQUIRED_COLUMNS: ExpectedColumnName[] = [
  'Department',
  'Job_Level',
  'Location',
  'Attrition',
];

function buildHeaderMap(headers: string[]): Map<ExpectedColumnName, string> {
  const normalizedToActual = new Map<string, string>();
  for (const h of headers) {
    if (h && h.trim() !== '') {
      normalizedToActual.set(normalizeKey(h), h);
    }
  }

  const matched = new Map<ExpectedColumnName, string>();
  for (const expected of EXPECTED_COLUMNS) {
    const aliases = COLUMN_ALIASES[expected];
    for (const alias of aliases) {
      const actual = normalizedToActual.get(normalizeKey(alias));
      if (actual) {
        matched.set(expected, actual);
        break;
      }
    }
  }
  return matched;
}

function cleanString(val: unknown): string | null {
  if (val === undefined || val === null) return null;
  const s = String(val).trim();
  if (s === '' || s.toLowerCase() === 'null' || s.toLowerCase() === 'n/a' || s.toLowerCase() === 'na' || s === '-') {
    return null;
  }
  return s;
}

function cleanNumber(val: unknown): number | null {
  if (val === undefined || val === null) return null;
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  const s = String(val).trim();
  if (s === '' || s.toLowerCase() === 'null' || s.toLowerCase() === 'n/a' || s.toLowerCase() === 'na' || s === '-') {
    return null;
  }
  const cleaned = s.replace(/[₹$,%\s,]/g, '').replace(/lakh(s)?/i, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseYesNo(val: unknown): 'Yes' | 'No' | null {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') {
    if (val === 1) return 'Yes';
    if (val === 0) return 'No';
    return null;
  }
  const s = cleanString(val)?.toLowerCase();
  if (!s) return null;
  if (['yes', 'y', '1', 'true', 'left', 'exited', 'attrited', 'terminated', 'resigned', 'separated'].includes(s)) {
    return 'Yes';
  }
  if (['no', 'n', '0', 'false', 'active', 'stayed', 'retained', 'current'].includes(s)) {
    return 'No';
  }
  return null;
}

function normalizeExitDate(val: unknown): string | null {
  if (val === undefined || val === null || val === '') return null;
  // Excel serial date numbers
  if (typeof val === 'number' && val > 20000 && val < 70000) {
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  }
  const s = cleanString(val);
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return s;
}

function normalizeJobLevel(val: string): string {
  const lower = val.toLowerCase();
  if (lower === '1' || lower === 'l1') return 'Junior';
  if (lower === '2' || lower === 'l2') return 'Mid-Level';
  if (lower === '3' || lower === 'l3') return 'Senior';
  if (lower === '4' || lower === 'l4') return 'Lead';
  if (lower === '5' || lower === 'l5') return 'Manager';
  if (lower === '6' || lower === 'l6') return 'Director';
  return val;
}

export interface ParsedDatasetResult {
  records: EmployeeRecord[];
  validation: DatasetValidationReport;
}

function processRawRows(
  rows: Record<string, unknown>[],
  fileName: string
): ParsedDatasetResult {
  if (!rows || rows.length === 0) {
    throw new Error('The uploaded file contains no data rows. Please check your Excel or CSV file.');
  }

  const headerSet = new Set<string>();
  rows.slice(0, 20).forEach((row) => {
    Object.keys(row).forEach((k) => headerSet.add(k));
  });
  const headers = Array.from(headerSet);
  const headerMap = buildHeaderMap(headers);

  const missingRequired = REQUIRED_COLUMNS.filter((col) => !headerMap.has(col));
  if (missingRequired.length > 0) {
    throw new Error(
      `Missing required column(s): ${missingRequired.join(', ')}. Ensure your dataset includes Department, Job_Level, Location, and Attrition.`
    );
  }

  const detectedColumns = EXPECTED_COLUMNS.filter((col) => headerMap.has(col));
  const missingOptionalColumns = EXPECTED_COLUMNS.filter((col) => !headerMap.has(col));

  const records: EmployeeRecord[] = [];
  let skippedEmptyRows = 0;
  let blankValuesHandled = 0;

  const getVal = (row: Record<string, unknown>, col: ExpectedColumnName): unknown => {
    const actualKey = headerMap.get(col);
    return actualKey ? row[actualKey] : undefined;
  };

  rows.forEach((row, index) => {
    const dept = cleanString(getVal(row, 'Department'));
    const levelRaw = cleanString(getVal(row, 'Job_Level'));
    const loc = cleanString(getVal(row, 'Location'));
    const attrParsed = parseYesNo(getVal(row, 'Attrition'));

    // Skip empty trailing rows
    if (!dept && !levelRaw && !loc && attrParsed === null) {
      skippedEmptyRows += 1;
      return;
    }

    if (!dept || !levelRaw || !loc || attrParsed === null) {
      blankValuesHandled += 1;
    }

    const employeeId =
      cleanString(getVal(row, 'Employee_ID')) ?? `EMP-${1001 + index}`;
    const department = dept ?? 'Unspecified';
    const jobLevel = levelRaw ? normalizeJobLevel(levelRaw) : 'Unspecified';
    const location = loc ?? 'Unspecified';
    const attrition = attrParsed ?? 'No';

    const tenureYears = cleanNumber(getVal(row, 'Tenure_Years'));
    const age = cleanNumber(getVal(row, 'Age'));
    const annualCtcLakh = cleanNumber(getVal(row, 'Annual_CTC_Lakh'));
    const workMode = cleanString(getVal(row, 'Work_Mode'));
    const commuteMinutes = cleanNumber(getVal(row, 'Commute_Minutes'));
    const overtime = parseYesNo(getVal(row, 'Overtime'));
    const jobSatisfaction = cleanNumber(getVal(row, 'Job_Satisfaction'));
    const workLifeBalance = cleanNumber(getVal(row, 'Work_Life_Balance'));
    const managerRating = cleanNumber(getVal(row, 'Manager_Rating'));
    const performanceRating = cleanNumber(getVal(row, 'Performance_Rating'));
    const yearsSincePromotion = cleanNumber(getVal(row, 'Years_Since_Promotion'));
    const trainingHours = cleanNumber(getVal(row, 'Training_Hours'));
    const gender = cleanString(getVal(row, 'Gender'));
    const exitDate = attrition === 'Yes' ? normalizeExitDate(getVal(row, 'Exit_Date')) : null;
    const exitType = attrition === 'Yes' ? cleanString(getVal(row, 'Exit_Type')) : null;
    const exitReason = attrition === 'Yes' ? cleanString(getVal(row, 'Exit_Reason')) : null;

    // Count blank optional numeric/categorical values safely handled
    const optionalChecks = [
      tenureYears,
      age,
      annualCtcLakh,
      workMode,
      overtime,
      jobSatisfaction,
      workLifeBalance,
      managerRating,
    ];
    for (const check of optionalChecks) {
      if (check === null) blankValuesHandled += 1;
    }

    records.push({
      employeeId,
      department,
      jobLevel,
      location,
      gender,
      age,
      tenureYears,
      annualCtcLakh,
      workMode,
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
  });

  if (records.length === 0) {
    throw new Error('No valid employee rows could be parsed from the uploaded file.');
  }

  const warnings: string[] = [];
  if (missingOptionalColumns.length > 0) {
    warnings.push(
      `Optional columns not found in file (${missingOptionalColumns.length}): ${missingOptionalColumns.join(', ')}. Related metrics or charts will display only available data.`
    );
  }
  if (skippedEmptyRows > 0) {
    warnings.push(`Skipped ${skippedEmptyRows} blank row(s) safely during import.`);
  }

  return {
    records,
    validation: {
      fileName,
      uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSample: false,
      totalRowsRead: rows.length,
      validRecordCount: records.length,
      skippedEmptyRows,
      detectedColumns,
      missingOptionalColumns,
      blankValuesHandled,
      warnings,
    },
  };
}

export async function parseUploadedWorkforceFile(file: File): Promise<ParsedDatasetResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';

  if (ext === 'csv') {
    return new Promise((resolve, reject) => {
      Papa.parse<Record<string, unknown>>(file, {
        header: true,
        skipEmptyLines: true,
        dynamicTyping: false,
        complete: (results) => {
          try {
            const parsed = processRawRows(results.data || [], file.name);
            resolve(parsed);
          } catch (err) {
            reject(err instanceof Error ? err : new Error('Failed to validate CSV dataset.'));
          }
        },
        error: (err) => reject(new Error(`CSV parsing failed: ${err.message}`)),
      });
    });
  }

  if (ext === 'xlsx' || ext === 'xls') {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.SheetNames[0];
    if (!firstSheet) {
      throw new Error('The uploaded Excel workbook contains no readable worksheets.');
    }
    const ws = workbook.Sheets[firstSheet];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
    return processRawRows(rows, file.name);
  }

  throw new Error('Unsupported file type. Please upload an Excel (.xlsx, .xls) or CSV (.csv) file.');
}

function getDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export function downloadFilteredCSVReport(
  records: EmployeeRiskRecord[],
  filters: FilterState
): void {
  const rows = records.map((r) => ({
    Employee_ID: r.employeeId,
    Department: r.department,
    Job_Level: r.jobLevel,
    Location: r.location,
    Gender: r.gender ?? '',
    Age: r.age ?? '',
    Tenure_Years: r.tenureYears ?? '',
    Annual_CTC_Lakh: r.annualCtcLakh ?? '',
    Work_Mode: r.workMode ?? '',
    Commute_Minutes: r.commuteMinutes ?? '',
    Overtime: r.overtime ?? '',
    Job_Satisfaction: r.jobSatisfaction ?? '',
    Work_Life_Balance: r.workLifeBalance ?? '',
    Manager_Rating: r.managerRating ?? '',
    Performance_Rating: r.performanceRating ?? '',
    Years_Since_Promotion: r.yearsSincePromotion ?? '',
    Training_Hours: r.trainingHours ?? '',
    Attrition: r.attrition,
    Exit_Date: r.exitDate ?? '',
    Exit_Type: r.exitType ?? '',
    Exit_Reason: r.exitReason ?? '',
    TalentTrack_Risk_Score: r.riskScore,
    TalentTrack_Risk_Tier: r.riskTier,
    Filter_Scope: `${filters.department} / ${filters.jobLevel} / ${filters.location}`,
  }));

  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `TalentTrack_HR_Attrition_Report_${getDateStamp()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadTemplateFile(sampleRecords: EmployeeRecord[], format: 'csv' | 'xlsx'): void {
  const rows = sampleRecords.slice(0, 40).map((r) => ({
    Employee_ID: r.employeeId,
    Department: r.department,
    Job_Level: r.jobLevel,
    Location: r.location,
    Gender: r.gender ?? '',
    Age: r.age ?? '',
    Tenure_Years: r.tenureYears ?? '',
    Annual_CTC_Lakh: r.annualCtcLakh ?? '',
    Work_Mode: r.workMode ?? '',
    Commute_Minutes: r.commuteMinutes ?? '',
    Overtime: r.overtime ?? '',
    Job_Satisfaction: r.jobSatisfaction ?? '',
    Work_Life_Balance: r.workLifeBalance ?? '',
    Manager_Rating: r.managerRating ?? '',
    Performance_Rating: r.performanceRating ?? '',
    Years_Since_Promotion: r.yearsSincePromotion ?? '',
    Training_Hours: r.trainingHours ?? '',
    Attrition: r.attrition,
    Exit_Date: r.exitDate ?? '',
    Exit_Type: r.exitType ?? '',
    Exit_Reason: r.exitReason ?? '',
  }));

  if (format === 'csv') {
    const csv = Papa.unparse(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'TalentTrack_21_Column_Template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Employee_Attrition');
  XLSX.writeFile(wb, 'TalentTrack_21_Column_Template.xlsx');
}
