import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { DatasetValidationReport, EXPECTED_COLUMNS } from '../types/hr';

interface DataManagementSectionProps {
  validation: DatasetValidationReport;
  filteredCount: number;
  onFileUpload: (file: File) => Promise<void>;
  onLoadSamplePreview: () => void;
  onDownloadCsv: () => void;
  onDownloadPdf: () => void;
  onDownloadTemplate: (format: 'csv' | 'xlsx') => void;
}

export function DataManagementSection({
  validation,
  filteredCount,
  onFileUpload,
  onLoadSamplePreview,
  onDownloadCsv,
  onDownloadPdf,
  onDownloadTemplate,
}: DataManagementSectionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSelectedFile = async (file: File) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsParsing(true);
    try {
      await onFileUpload(file);
      setSuccessMsg(
        `Successfully imported "${file.name}". All KPIs, six visualizations, Executive Summary, and Business Storytelling have been recalculated from your uploaded dataset.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to parse the selected file.');
    } finally {
      setIsParsing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <section aria-label="Dataset Upload and Reporting Center" className="space-y-5">
      <div>
        <p className="text-xs font-medium text-teal-700">Dataset Upload & Reports</p>
        <h2 className="font-display text-xl font-bold text-[#0B1B34] tracking-tight mt-0.5">
          Upload HR Attrition Dataset (.xlsx / .csv) & Export Reports
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Designed for employee attrition datasets (~1,200 records, 21 columns). Automatically validates required columns and handles blank values safely.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Upload & Schema Validation Panel */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0B1B34]">
                Excel & CSV Dataset Upload
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {validation.isSample ? 'Currently viewing Sample Preview' : 'Uploaded Dataset'}:{' '}
                <span className="font-medium text-[#0B1B34]">{validation.fileName}</span>
              </p>
            </div>

            {!validation.isSample && (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setSuccessMsg(null);
                  onLoadSamplePreview();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Switch to Sample Preview</span>
              </button>
            )}
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleSelectedFile(file);
            }}
            className={`border-2 border-dashed rounded-xl p-7 text-center transition-colors ${
              isDragging
                ? 'border-teal-600 bg-teal-50/40'
                : 'border-slate-300 bg-[#F8FAFC] hover:border-blue-600'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleSelectedFile(file);
              }}
            />
            <div className="w-11 h-11 rounded-xl bg-[#0B1B34] text-white flex items-center justify-center mx-auto mb-3">
              <Upload className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="font-display text-sm font-semibold text-[#0B1B34]">
              {isParsing
                ? 'Validating columns and processing records...'
                : 'Drop your Excel (.xlsx) or CSV (.csv) dataset here'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-lg mx-auto">
              Required columns: Department, Job_Level, Location, Attrition. Automatically detects all 21 standard HR attrition columns including Tenure_Years, Age, Work_Mode, Overtime, Annual_CTC_Lakh, Job_Satisfaction, Work_Life_Balance, Manager_Rating, Years_Since_Promotion, and Exit_Reason.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={isParsing}
                onClick={() => inputRef.current?.click()}
                className="px-4 py-2 rounded-lg bg-[#0B1B34] text-white text-xs font-semibold hover:bg-[#12284B] transition-colors cursor-pointer disabled:opacity-50"
              >
                Select File to Upload
              </button>
              <button
                type="button"
                onClick={() => onDownloadTemplate('xlsx')}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                21-Column Excel Template
              </button>
              <button
                type="button"
                onClick={() => onDownloadTemplate('csv')}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                21-Column CSV Template
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs text-teal-900"
            >
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Column Detection & Validation Summary */}
          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#0B1B34]">
                Schema Validation Summary
              </span>
              <span className="font-mono text-slate-600 tabular-nums">
                {validation.detectedColumns.length} / {EXPECTED_COLUMNS.length} expected columns detected · {validation.validRecordCount.toLocaleString()} valid rows
              </span>
            </div>

            {validation.warnings.length > 0 && (
              <div className="space-y-1.5">
                {validation.warnings.map((w, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="text-[11px] text-slate-500 leading-relaxed">
              <span className="font-medium text-slate-700">Detected columns: </span>
              {validation.detectedColumns.join(' · ')}
            </div>
          </div>
        </div>

        {/* Reports & Downloads Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h3 className="font-display text-base font-semibold text-[#0B1B34]">
              TalentTrack Report Exports
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Generated directly from the currently filtered workforce ({filteredCount.toLocaleString()} records).
            </p>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-slate-200 p-4 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#0B1B34] text-white flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0B1B34]">
                    Executive PDF Report
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Includes KPIs, Executive Summary, Business Storytelling (Context, Insight & Action), Key Findings, and HR Recommendations.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onDownloadPdf}
                disabled={filteredCount === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export PDF</span>
              </button>
            </div>

            <div className="rounded-lg border border-slate-200 p-4 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#0B1B34]">
                    Filtered Dataset CSV
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Downloads all 21 columns for the active filter slice enriched with TalentTrack risk scores.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onDownloadCsv}
                disabled={filteredCount === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-[#0B1B34] text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
            All Excel/CSV parsing, statistical calculations, and PDF generation run securely inside your browser with zero external upload required.
          </p>
        </div>
      </div>
    </section>
  );
}
