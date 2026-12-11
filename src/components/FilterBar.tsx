import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { FilterState } from '../types/hr';

interface FilterBarProps {
  filters: FilterState;
  departments: string[];
  jobLevels: string[];
  locations: string[];
  filteredCount: number;
  totalCount: number;
  onChange: (next: FilterState) => void;
  onReset: () => void;
}

export function FilterBar({
  filters,
  departments,
  jobLevels,
  locations,
  filteredCount,
  totalCount,
  onChange,
  onReset,
}: FilterBarProps) {
  const hasActiveFilter =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All';

  return (
    <section
      aria-label="Workforce Filters"
      className="bg-white border border-slate-200 rounded-xl px-5 py-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 shrink-0 pr-1">
            <SlidersHorizontal className="w-4 h-4 text-teal-600" aria-hidden="true" />
            <span>Filters</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 max-w-3xl">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500">Department</span>
              <select
                value={filters.department}
                onChange={(e) => onChange({ ...filters, department: e.target.value })}
                className="h-10 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-medium text-[#0B1B34] focus:border-blue-600 focus:bg-white focus:outline-none transition-colors"
              >
                <option value="All">All Departments ({departments.length})</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500">Job Level</span>
              <select
                value={filters.jobLevel}
                onChange={(e) => onChange({ ...filters, jobLevel: e.target.value })}
                className="h-10 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-medium text-[#0B1B34] focus:border-blue-600 focus:bg-white focus:outline-none transition-colors"
              >
                <option value="All">All Job Levels ({jobLevels.length})</option>
                {jobLevels.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500">Location</span>
              <select
                value={filters.location}
                onChange={(e) => onChange({ ...filters, location: e.target.value })}
                className="h-10 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 text-sm font-medium text-[#0B1B34] focus:border-blue-600 focus:bg-white focus:outline-none transition-colors"
              >
                <option value="All">All Locations ({locations.length})</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-4 pt-2 lg:pt-4 border-t lg:border-t-0 border-slate-100 shrink-0">
          <div className="text-xs text-slate-500 tabular-nums">
            Showing{' '}
            <span className="font-mono font-semibold text-[#0B1B34]">
              {filteredCount.toLocaleString()}
            </span>{' '}
            of{' '}
            <span className="font-mono font-medium text-slate-700">
              {totalCount.toLocaleString()}
            </span>{' '}
            employees
          </div>

          <button
            type="button"
            onClick={onReset}
            disabled={!hasActiveFilter}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              hasActiveFilter
                ? 'bg-[#0B1B34] text-white hover:bg-[#12284B] cursor-pointer'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Filters</span>
          </button>
        </div>
      </div>
    </section>
  );
}
