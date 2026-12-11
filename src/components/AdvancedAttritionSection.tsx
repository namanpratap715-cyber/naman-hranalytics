import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdvancedAnalytics, ChartDataBundle, RiskTier } from '../types/hr';

interface AdvancedAttritionSectionProps {
  advanced: AdvancedAnalytics;
  charts: ChartDataBundle;
}

function getHeatmapCellStyle(rate: number, total: number): string {
  if (total === 0) return 'bg-slate-50 text-slate-300';
  if (rate >= 24) return 'bg-red-100 text-red-900 font-semibold';
  if (rate >= 16) return 'bg-amber-100 text-amber-900 font-semibold';
  if (rate >= 10) return 'bg-blue-50 text-blue-900 font-medium';
  return 'bg-teal-50 text-teal-900 font-medium';
}

function getRiskLabelClass(tier: RiskTier): string {
  if (tier === 'High') return 'text-red-700 font-semibold';
  if (tier === 'Moderate') return 'text-amber-700 font-semibold';
  return 'text-teal-700 font-medium';
}

export function AdvancedAttritionSection({
  advanced,
  charts,
}: AdvancedAttritionSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'active-risk' | 'departed' | 'all'>('active-risk');
  const [riskFilter, setRiskFilter] = useState<'All' | RiskTier>('All');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return advanced.riskRecords.filter((r) => {
      if (statusFilter === 'active-risk' && r.attrition !== 'No') return false;
      if (statusFilter === 'departed' && r.attrition !== 'Yes') return false;
      if (riskFilter !== 'All' && r.riskTier !== riskFilter) return false;
      if (!q) return true;
      return (
        r.employeeId.toLowerCase().includes(q) ||
        r.department.toLowerCase().includes(q) ||
        r.jobLevel.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q) ||
        (r.workMode ?? '').toLowerCase().includes(q) ||
        (r.exitReason ?? '').toLowerCase().includes(q)
      );
    });
  }, [advanced.riskRecords, searchQuery, statusFilter, riskFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRoster.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredRoster.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <section aria-label="Advanced Attrition Analysis" className="space-y-6">
      <div>
        <p className="text-xs font-medium text-blue-700">Deep-Dive Diagnostics</p>
        <h2 className="font-display text-xl font-bold text-[#0B1B34] tracking-tight mt-0.5">
          Advanced Attrition Analysis
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Statistical comparison of active staff versus leavers, exit cadence, Department × Job Level matrix, and active retention risk register.
        </p>
      </div>

      {/* Row 1: Active vs Leaver Driver Comparison + Exit Trend */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-4">
            <h3 className="font-display text-base font-semibold text-[#0B1B34]">
              Active vs. Leaver Factor Comparison
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Mean values calculated only from non-blank fields present in the active dataset.
            </p>
          </div>

          {advanced.driverComparisons.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              Upload a dataset with numeric HR factor columns (Tenure, Satisfaction, Overtime, CTC) to view factor comparisons.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-2.5 text-left pr-4">Workforce Indicator</th>
                    <th className="py-2.5 text-right px-3">Active Staff</th>
                    <th className="py-2.5 text-right px-3">Leavers</th>
                    <th className="py-2.5 text-right pl-3">Difference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {advanced.driverComparisons.map((row) => (
                    <tr key={row.metric} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 pr-4 font-medium text-[#0B1B34]">{row.metric}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700 tabular-nums">
                        {row.activeValue}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#0B1B34] font-medium tabular-nums">
                        {row.leaverValue}
                      </td>
                      <td
                        className={`py-2.5 pl-3 text-right font-mono tabular-nums font-semibold ${
                          row.impactDirection === 'critical'
                            ? 'text-red-700'
                            : row.impactDirection === 'elevated'
                            ? 'text-blue-700'
                            : 'text-slate-600'
                        }`}
                      >
                        {row.deltaText}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="xl:col-span-5 flex flex-col gap-5">
          {/* Active Risk Cohort Summary */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0B1B34]">
                Active Retention Risk Cohorts
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Multi-factor risk score across overtime, satisfaction, WLB, manager rating, tenure, and promotion lag.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
              <div>
                <p className="text-xs font-medium text-red-700">High Risk</p>
                <p className="font-mono text-2xl font-semibold text-[#0B1B34] mt-1 tabular-nums">
                  {advanced.highRiskCount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-amber-700">Moderate</p>
                <p className="font-mono text-2xl font-semibold text-[#0B1B34] mt-1 tabular-nums">
                  {advanced.moderateRiskCount.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-teal-700">Low Risk</p>
                <p className="font-mono text-2xl font-semibold text-[#0B1B34] mt-1 tabular-nums">
                  {advanced.lowRiskCount.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          {/* Monthly Exit Trend from Exit_Date */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex-1 flex flex-col justify-between">
            <div className="mb-3">
              <h3 className="font-display text-base font-semibold text-[#0B1B34]">
                Monthly Exit Trend (Exit_Date)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Chronological exits aggregated by Exit_Date month.
              </p>
            </div>

            {charts.monthlyExits.length === 0 ? (
              <div className="h-[180px] flex items-center justify-center text-xs text-slate-400 bg-[#F8FAFC] rounded-lg border border-dashed border-slate-200 px-4 text-center">
                No valid Exit_Date values found in the current selection.
              </div>
            ) : (
              <div className="h-[190px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.monthlyExits} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="exitTrendGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.24} />
                        <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fontSize: 10, fill: '#475569' }}
                      axisLine={{ stroke: '#E2E8F0' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#CBD5E1',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(val: unknown) => [`${Number(val)} exits`, 'Exits']}
                    />
                    <Area
                      type="monotone"
                      dataKey="exits"
                      stroke="#1D4ED8"
                      strokeWidth={2}
                      fill="url(#exitTrendGrad)"
                      dot={{ r: 3, fill: '#1D4ED8', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Department x Job Level Attrition Matrix */}
      {advanced.matrixDepartments.length > 0 && advanced.matrixJobLevels.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0B1B34]">
                Department × Job Level Attrition Matrix
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Cross-tabulation of attrition rates (%) to pinpoint high-turnover pockets.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Low &lt;10%</span>
              <span aria-hidden="true">·</span>
              <span>Watch 10–15%</span>
              <span aria-hidden="true">·</span>
              <span>Elevated 16–23%</span>
              <span aria-hidden="true">·</span>
              <span className="text-red-700 font-medium">Critical 24%+</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-2.5 px-3 text-left">Department</th>
                  {advanced.matrixJobLevels.map((lvl) => (
                    <th key={lvl} className="py-2.5 px-3 text-right whitespace-nowrap">
                      {lvl}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {advanced.matrixDepartments.map((dept) => (
                  <tr key={dept}>
                    <td className="py-2.5 px-3 font-medium text-[#0B1B34] whitespace-nowrap">
                      {dept}
                    </td>
                    {advanced.matrixJobLevels.map((lvl) => {
                      const cell = advanced.matrixLookup[`${dept}__${lvl}`];
                      const total = cell?.total ?? 0;
                      const rate = cell?.attritionRate ?? 0;
                      return (
                        <td key={lvl} className="p-1.5 text-right">
                          <div
                            className={`rounded-md px-2.5 py-2 font-mono tabular-nums ${getHeatmapCellStyle(
                              rate,
                              total
                            )}`}
                            title={
                              total > 0
                                ? `${dept} / ${lvl}: ${cell.exits} exits of ${total} (${rate.toFixed(1)}%)`
                                : 'No employees in segment'
                            }
                          >
                            {total > 0 ? `${rate.toFixed(1)}%` : '—'}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Row 3: Employee Record & Risk Explorer */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#0B1B34]">
              Employee Attrition & Risk Explorer
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Inspect individual employee records, exit reasons, and retention risk drivers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID, dept, location, reason..."
                className="h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-[#F8FAFC] text-xs text-[#0B1B34] placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none w-56"
              />
            </div>

            <div className="flex items-center p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'active-risk', label: 'Active Watchlist' },
                  { id: 'departed', label: 'Exits Only' },
                  { id: 'all', label: 'All' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-white text-[#0B1B34] shadow-xs'
                      : 'text-slate-600 hover:text-[#0B1B34]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by Risk Tier"
              value={riskFilter}
              onChange={(e) => {
                setRiskFilter(e.target.value as 'All' | RiskTier);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-medium text-[#0B1B34] focus:border-blue-600 focus:outline-none"
            >
              <option value="All">All Risk Tiers</option>
              <option value="High">High Risk</option>
              <option value="Moderate">Moderate Risk</option>
              <option value="Low">Low Risk</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                <th className="py-2.5 pr-3 text-left">Employee_ID</th>
                <th className="py-2.5 px-3 text-left">Department / Level</th>
                <th className="py-2.5 px-3 text-left">Location / Mode</th>
                <th className="py-2.5 px-3 text-right">Tenure</th>
                <th className="py-2.5 px-3 text-right">CTC (Lakh)</th>
                <th className="py-2.5 px-3 text-left">Status</th>
                <th className="py-2.5 px-3 text-right">Risk Score</th>
                <th className="py-2.5 pl-3 text-left">Exit Reason / Risk Factors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No matching employee records found.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((emp) => (
                  <tr key={emp.employeeId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 pr-3 font-mono font-semibold text-[#0B1B34] whitespace-nowrap">
                      {emp.employeeId}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <p className="text-[#0B1B34] font-medium">{emp.department}</p>
                      <p className="text-[11px] text-slate-500">{emp.jobLevel}</p>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <p className="text-slate-700">{emp.location}</p>
                      <p className="text-[11px] text-slate-500">{emp.workMode ?? '—'}</p>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {emp.tenureYears !== null ? `${emp.tenureYears.toFixed(1)} yrs` : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {emp.annualCtcLakh !== null ? `₹${emp.annualCtcLakh.toFixed(1)}L` : '—'}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={
                          emp.attrition === 'Yes'
                            ? 'text-red-700 font-medium'
                            : 'text-teal-700 font-medium'
                        }
                      >
                        {emp.attrition === 'Yes' ? 'Exited' : 'Active'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <span className={`font-mono tabular-nums ${getRiskLabelClass(emp.riskTier)}`}>
                        {emp.riskScore} · {emp.riskTier}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-slate-600 max-w-xs truncate">
                      {emp.attrition === 'Yes' && emp.exitReason
                        ? `${emp.exitReason}${emp.exitType ? ` (${emp.exitType})` : ''}`
                        : emp.riskFactors.slice(0, 2).join(' · ')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span className="tabular-nums">
            Showing {filteredRoster.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, filteredRoster.length)} of{' '}
            {filteredRoster.length.toLocaleString()} records
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <span className="font-mono tabular-nums px-1.5">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
