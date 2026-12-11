import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpenText,
  Database,
  Download,
  FileSpreadsheet,
  Info,
  LayoutDashboard,
  Menu,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import { SAMPLE_DATASET, SAMPLE_VALIDATION_REPORT } from './data/defaultDataset';
import {
  ActiveSection,
  DatasetValidationReport,
  EmployeeRecord,
  FilterState,
} from './types/hr';
import {
  buildBusinessStory,
  buildChartData,
  calculateAdvancedAnalytics,
  calculateKPIs,
  filterEmployees,
  getFilterOptions,
} from './utils/analytics';
import {
  downloadFilteredCSVReport,
  downloadTemplateFile,
  parseUploadedWorkforceFile,
} from './utils/fileHandlers';
import { generateTalentTrackPDFReport } from './utils/pdfReport';
import { BrandLogo } from './components/BrandLogo';
import { FilterBar } from './components/FilterBar';
import { KpiCards } from './components/KpiCards';
import { ExecutiveSummary } from './components/ExecutiveSummary';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { BusinessStorySection } from './components/BusinessStorySection';
import { AdvancedAttritionSection } from './components/AdvancedAttritionSection';
import { DataManagementSection } from './components/DataManagementSection';

const NAV_ITEMS: Array<{
  id: ActiveSection;
  label: string;
  breadcrumb: string;
  icon: typeof LayoutDashboard;
}> = [
  {
    id: 'overview',
    label: 'Executive Overview',
    breadcrumb: 'Executive Overview',
    icon: LayoutDashboard,
  },
  {
    id: 'charts',
    label: 'Visualizations',
    breadcrumb: 'Workforce Visualizations',
    icon: BarChart3,
  },
  {
    id: 'story',
    label: 'Business Storytelling',
    breadcrumb: 'Business Storytelling – Context, Insight & Action',
    icon: BookOpenText,
  },
  {
    id: 'advanced',
    label: 'Advanced Analysis',
    breadcrumb: 'Advanced Attrition Analysis',
    icon: ShieldAlert,
  },
  {
    id: 'data',
    label: 'Upload & Reports',
    breadcrumb: 'Dataset Upload & Reports',
    icon: Database,
  },
];

const INITIAL_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
};

export default function App() {
  const [dataset, setDataset] = useState<EmployeeRecord[]>(SAMPLE_DATASET);
  const [validation, setValidation] = useState<DatasetValidationReport>(
    SAMPLE_VALIDATION_REPORT
  );
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickUploadError, setQuickUploadError] = useState<string | null>(null);
  const [isQuickUploading, setIsQuickUploading] = useState(false);
  const quickFileInputRef = useRef<HTMLInputElement | null>(null);

  const filterOptions = useMemo(() => getFilterOptions(dataset), [dataset]);

  const filteredRecords = useMemo(
    () => filterEmployees(dataset, filters),
    [dataset, filters]
  );

  const kpis = useMemo(() => calculateKPIs(filteredRecords), [filteredRecords]);

  const charts = useMemo(() => buildChartData(filteredRecords), [filteredRecords]);

  const advanced = useMemo(
    () => calculateAdvancedAnalytics(filteredRecords, charts),
    [filteredRecords, charts]
  );

  const story = useMemo(
    () => buildBusinessStory(filteredRecords, kpis, charts, advanced, filters),
    [filteredRecords, kpis, charts, advanced, filters]
  );

  const handleFileUpload = async (file: File) => {
    setQuickUploadError(null);
    const result = await parseUploadedWorkforceFile(file);
    setDataset(result.records);
    setValidation(result.validation);
    setFilters(INITIAL_FILTERS);
  };

  const handleQuickInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsQuickUploading(true);
    setQuickUploadError(null);
    try {
      await handleFileUpload(file);
    } catch (err) {
      setQuickUploadError(
        err instanceof Error ? err.message : 'Failed to process the uploaded file.'
      );
    } finally {
      setIsQuickUploading(false);
      if (quickFileInputRef.current) quickFileInputRef.current.value = '';
    }
  };

  const handleLoadSamplePreview = () => {
    setQuickUploadError(null);
    setDataset(SAMPLE_DATASET);
    setValidation(SAMPLE_VALIDATION_REPORT);
    setFilters(INITIAL_FILTERS);
  };

  const handleDownloadCsv = () => {
    downloadFilteredCSVReport(advanced.riskRecords, filters);
  };

  const handleDownloadPdf = () => {
    generateTalentTrackPDFReport(
      kpis,
      charts,
      story,
      filters,
      validation.fileName
    );
  };

  const handleDownloadTemplate = (format: 'csv' | 'xlsx') => {
    downloadTemplateFile(SAMPLE_DATASET, format);
  };

  const currentNav = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  const handleSelectNav = (id: ActiveSection) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA] text-[#0B1B34] flex">
      {/* Hidden quick upload input reachable from header & sample banner */}
      <input
        ref={quickFileInputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        className="hidden"
        onChange={handleQuickInputChange}
      />

      {/* Desktop Sidebar Navigation */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0B1B34] text-white border-r border-[#162D52] z-30">
        <div className="h-16 px-6 flex items-center border-b border-[#162D52]">
          <BrandLogo variant="dark" />
        </div>

        <nav aria-label="TalentTrack Primary Navigation" className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#14305B] text-white'
                    : 'text-slate-300 hover:bg-[#112445] hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-teal-400' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#162D52] space-y-3">
          <div className="px-2 space-y-1">
            <p className="text-xs font-medium text-slate-400">
              {validation.isSample ? 'Sample Preview Mode' : 'Uploaded Dataset'}
            </p>
            <p className="text-xs font-medium text-white truncate" title={validation.fileName}>
              {validation.fileName}
            </p>
            <p className="text-[11px] font-mono text-teal-300 tabular-nums">
              {dataset.length.toLocaleString()} rows · {validation.detectedColumns.length}/21 cols
            </p>
          </div>
          <button
            type="button"
            disabled={isQuickUploading}
            onClick={() => quickFileInputRef.current?.click()}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#14305B] hover:bg-[#1B3F75] text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
            <span>{isQuickUploading ? 'Importing...' : 'Upload Excel / CSV'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#071326]/60 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#0B1B34] text-white flex flex-col h-full z-10 shadow-xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#162D52]">
              <BrandLogo variant="dark" compact />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#14305B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Mobile Navigation" className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#14305B] text-white'
                        : 'text-slate-300 hover:bg-[#112445] hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-teal-400' : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-[#162D52] text-xs text-slate-400">
              TalentTrack · HR Attrition & Workforce Analytics
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Bar Contract: Breadcrumb on Left, Concise Primary Actions on Right */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#0B1B34] hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo variant="light" compact />
            </div>
            <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
              <span className="font-display font-semibold text-[#0B1B34] whitespace-nowrap">
                TalentTrack
              </span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="text-slate-600 font-medium truncate">
                {currentNav.breadcrumb}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleDownloadCsv}
              disabled={filteredRecords.length === 0}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-[#0B1B34] hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={filteredRecords.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1B34] text-white text-xs font-semibold hover:bg-[#12284B] transition-colors cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
              <span>Export PDF</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Corporate Dashboard Header */}
          <section className="bg-[#0B1B34] text-white rounded-xl px-6 py-6 sm:px-8 sm:py-7 border border-[#162D52]">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-teal-300 tracking-wide">
                  TalentTrack · HR Attrition & Workforce Analytics
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
                  HR Attrition & Workforce Analytics
                </h1>
                <p className="text-sm text-slate-300 max-w-2xl">
                  Turning Workforce Data into Smarter Retention Decisions
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  disabled={isQuickUploading}
                  onClick={() => quickFileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-teal-500 text-[#071326] text-xs font-bold hover:bg-teal-400 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isQuickUploading ? 'Processing File...' : 'Upload Excel / CSV'}</span>
                </button>
              </div>
            </div>
          </section>

          {/* Separately Labelled Sample Preview vs Uploaded Dataset Status Notice */}
          {validation.isSample ? (
            <div className="bg-blue-50/80 border border-blue-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start sm:items-center gap-2.5 text-xs text-[#0B1B34]">
                <Info className="w-4 h-4 text-blue-700 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
                <span>
                  <strong>Sample Preview Mode:</strong> Displaying an illustrative 1,200-record, 21-column HR attrition dataset. Upload your own Excel (<code>.xlsx</code>) or CSV (<code>.csv</code>) file to recalculate all metrics from your actual data.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => quickFileInputRef.current?.click()}
                  className="px-3 py-1.5 rounded-lg bg-[#0B1B34] text-white text-xs font-semibold hover:bg-[#12284B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Upload Dataset
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadTemplate('xlsx')}
                  className="px-3 py-1.5 rounded-lg border border-blue-200 bg-white text-blue-800 text-xs font-semibold hover:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Sample Excel
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-teal-50/70 border border-teal-200 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="text-xs text-teal-950">
                <strong>Uploaded Dataset Active:</strong> {validation.fileName} ·{' '}
                <span className="font-mono tabular-nums">
                  {validation.validRecordCount.toLocaleString()} records
                </span>{' '}
                ·{' '}
                <span className="font-mono tabular-nums">
                  {validation.detectedColumns.length}/21 columns detected
                </span>
                {validation.warnings.length > 0 && (
                  <span className="text-amber-800"> · {validation.warnings[0]}</span>
                )}
              </div>
              <button
                type="button"
                onClick={handleLoadSamplePreview}
                className="text-xs font-semibold text-teal-900 hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Switch to Sample Preview
              </button>
            </div>
          )}

          {quickUploadError && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 text-xs text-red-800"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{quickUploadError}</span>
              </div>
              <button
                type="button"
                onClick={() => setQuickUploadError(null)}
                aria-label="Dismiss upload error"
                className="text-red-700 hover:text-red-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Global Interactive Filter Bar */}
          <FilterBar
            filters={filters}
            departments={filterOptions.departments}
            jobLevels={filterOptions.jobLevels}
            locations={filterOptions.locations}
            filteredCount={filteredRecords.length}
            totalCount={dataset.length}
            onChange={setFilters}
            onReset={() => setFilters(INITIAL_FILTERS)}
          />

          {/* Dynamic Workspace Views */}
          {activeSection === 'overview' && (
            <div className="space-y-8">
              <KpiCards kpis={kpis} />
              <ExecutiveSummary
                summary={story.executiveSummary}
                isSample={validation.isSample}
              />
              <AnalyticsCharts charts={charts} />
              <BusinessStorySection
                story={story}
                onDownloadPdf={handleDownloadPdf}
              />
              <AdvancedAttritionSection advanced={advanced} charts={charts} />
              <DataManagementSection
                validation={validation}
                filteredCount={filteredRecords.length}
                onFileUpload={handleFileUpload}
                onLoadSamplePreview={handleLoadSamplePreview}
                onDownloadCsv={handleDownloadCsv}
                onDownloadPdf={handleDownloadPdf}
                onDownloadTemplate={handleDownloadTemplate}
              />
            </div>
          )}

          {activeSection === 'charts' && (
            <div className="space-y-6">
              <KpiCards kpis={kpis} />
              <AnalyticsCharts charts={charts} />
            </div>
          )}

          {activeSection === 'story' && (
            <div className="space-y-6">
              <KpiCards kpis={kpis} />
              <ExecutiveSummary
                summary={story.executiveSummary}
                isSample={validation.isSample}
              />
              <BusinessStorySection
                story={story}
                onDownloadPdf={handleDownloadPdf}
              />
            </div>
          )}

          {activeSection === 'advanced' && (
            <div className="space-y-6">
              <KpiCards kpis={kpis} />
              <AdvancedAttritionSection advanced={advanced} charts={charts} />
            </div>
          )}

          {activeSection === 'data' && (
            <DataManagementSection
              validation={validation}
              filteredCount={filteredRecords.length}
              onFileUpload={handleFileUpload}
              onLoadSamplePreview={handleLoadSamplePreview}
              onDownloadCsv={handleDownloadCsv}
              onDownloadPdf={handleDownloadPdf}
              onDownloadTemplate={handleDownloadTemplate}
            />
          )}
        </main>

        {/* Corporate Footer */}
        <footer className="mt-10 border-t border-slate-200 bg-white">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-bold text-[#0B1B34]">TalentTrack</span>
              <span aria-hidden="true">·</span>
              <span>HR Attrition & Workforce Analytics</span>
              <span aria-hidden="true">·</span>
              <span>Turning Workforce Data into Smarter Retention Decisions</span>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="text-slate-600 hover:text-[#0B1B34] font-medium cursor-pointer"
              >
                Download CSV
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="text-slate-600 hover:text-[#0B1B34] font-medium cursor-pointer"
              >
                Download PDF
              </button>
              <span aria-hidden="true">·</span>
              <span>© {new Date().getFullYear()} TalentTrack</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
