import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartDataBundle } from '../types/hr';

interface AnalyticsChartsProps {
  charts: ChartDataBundle;
}

const COLORS = {
  navy: '#0B1B34',
  navyMid: '#1B3A6B',
  blue: '#1D4ED8',
  teal: '#0D9488',
  sky: '#0284C7',
  crimson: '#DC2626',
  slateBar: '#CBD5E1',
  slateGrid: '#E2E8F0',
  slateAxis: '#64748B',
};

const DONUT_PALETTE = ['#0B1B34', '#0D9488', '#1D4ED8', '#0284C7', '#64748B'];

function UnavailableNotice({ message }: { message: string }) {
  return (
    <div className="h-[270px] flex items-center justify-center text-center px-6 text-sm text-slate-500 bg-[#F8FAFC] rounded-lg border border-dashed border-slate-200">
      {message}
    </div>
  );
}

interface ChartCardProps {
  index: string;
  subtitle: string;
  title: string;
  footnote: string;
  children: React.ReactNode;
}

function ChartCard({ index, subtitle, title, footnote, children }: ChartCardProps) {
  return (
    <article className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
      <div>
        <p className="text-xs font-medium text-slate-500">
          {index} · {subtitle}
        </p>
        <h3 className="mt-1 font-display text-base font-semibold text-[#0B1B34]">
          {title}
        </h3>
      </div>

      <div className="w-full min-h-[275px]">{children}</div>

      <p className="text-xs text-slate-500 border-t border-slate-100 pt-3">
        {footnote}
      </p>
    </article>
  );
}

export function AnalyticsCharts({ charts }: AnalyticsChartsProps) {
  const hasRecords = charts.byDepartment.length > 0;
  const totalWorkModeExits = charts.byWorkMode.reduce((sum, item) => sum + item.exits, 0);

  return (
    <section aria-label="Workforce Data Visualizations" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0B1B34] tracking-tight">
            Workforce Attrition Visualizations
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Six interactive diagnostic views calculated directly from your active dataset and filter selection.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* 1. Attrition by Department (Horizontal Bar Chart) */}
        <ChartCard
          index="Chart 01"
          subtitle="Department Comparison"
          title="Attrition by Department"
          footnote="Compares attrition rate (%) and exit headcount across departments."
        >
          {!hasRecords ? (
            <UnavailableNotice message="No employee records match the active filter selection." />
          ) : (
            <ResponsiveContainer width="100%" height={275}>
              <BarChart
                data={charts.byDepartment}
                layout="vertical"
                margin={{ top: 6, right: 24, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.slateGrid} horizontal={false} />
                <XAxis
                  type="number"
                  unit="%"
                  tick={{ fontSize: 11, fill: COLORS.slateAxis }}
                  axisLine={{ stroke: COLORS.slateGrid }}
                  tickLine={false}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={120}
                  tick={{ fontSize: 12, fill: COLORS.navy, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, _name, item) => {
                    const row = item?.payload as { exits?: number; total?: number };
                    return [
                      `${Number(value).toFixed(1)}% (${row?.exits ?? 0} exits / ${row?.total ?? 0} staff)`,
                      'Attrition Rate',
                    ];
                  }}
                />
                <Bar dataKey="attritionRate" name="Attrition Rate" radius={[0, 4, 4, 0]} barSize={20}>
                  {charts.byDepartment.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={idx === 0 && entry.attritionRate > 0 ? COLORS.crimson : COLORS.teal}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 2. Attrition by Job Level (Composed Bar + Line Chart) */}
        <ChartCard
          index="Chart 02"
          subtitle="Seniority Bands"
          title="Attrition by Job Level"
          footnote="Contrasts active staff and departed volume against attrition rate (%) across job levels."
        >
          {!hasRecords ? (
            <UnavailableNotice message="No employee records match the active filter selection." />
          ) : (
            <ResponsiveContainer width="100%" height={275}>
              <ComposedChart
                data={charts.byJobLevel}
                margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.slateGrid} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: COLORS.navy }}
                  axisLine={{ stroke: COLORS.slateGrid }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: COLORS.slateAxis }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  unit="%"
                  tick={{ fontSize: 11, fill: COLORS.blue }}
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
                  formatter={(value: unknown, name: unknown) => {
                    const label = String(name);
                    if (label === 'Attrition Rate') return [`${Number(value).toFixed(1)}%`, label];
                    return [Number(value).toLocaleString(), label];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Bar
                  yAxisId="left"
                  dataKey="active"
                  name="Active Staff"
                  fill={COLORS.navy}
                  radius={[4, 4, 0, 0]}
                  barSize={20}
                />
                <Bar
                  yAxisId="left"
                  dataKey="exits"
                  name="Exits"
                  fill={COLORS.teal}
                  radius={[4, 4, 0, 0]}
                  barSize={20}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="attritionRate"
                  name="Attrition Rate"
                  stroke={COLORS.blue}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: COLORS.blue, stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 3. Attrition by Age Group (Vertical Bar Chart) */}
        <ChartCard
          index="Chart 03"
          subtitle="Demographic Profile"
          title="Attrition by Age Group"
          footnote="Identifies which age bands experience higher exit frequency and attrition percentage."
        >
          {!charts.hasAgeData ? (
            <UnavailableNotice message="Age column is missing or blank in the active dataset." />
          ) : (
            <ResponsiveContainer width="100%" height={275}>
              <BarChart
                data={charts.byAgeGroup}
                margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.slateGrid} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: COLORS.navy }}
                  axisLine={{ stroke: COLORS.slateGrid }}
                  tickLine={false}
                />
                <YAxis
                  unit="%"
                  tick={{ fontSize: 11, fill: COLORS.slateAxis }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, _name, item) => {
                    const row = item?.payload as { exits?: number; total?: number };
                    return [
                      `${Number(value).toFixed(1)}% (${row?.exits ?? 0} exits / ${row?.total ?? 0} staff)`,
                      'Attrition Rate',
                    ];
                  }}
                />
                <Bar dataKey="attritionRate" name="Attrition Rate" radius={[4, 4, 0, 0]} barSize={30}>
                  {charts.byAgeGroup.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.attritionRate >= 18 ? COLORS.crimson : COLORS.blue}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 4. Attrition by Work Mode (Donut Chart + Structured Legend) */}
        <ChartCard
          index="Chart 04"
          subtitle="Work Arrangement"
          title="Attrition by Work Mode"
          footnote="Displays exit distribution and group attrition rate across Remote, Hybrid, and On-site modes."
        >
          {!charts.hasWorkModeData ? (
            <UnavailableNotice message="Work_Mode column is missing or blank in the active dataset." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 h-[275px]">
              <div className="sm:col-span-6 h-[220px] sm:h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={charts.byWorkMode}
                      dataKey="exits"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {charts.byWorkMode.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={DONUT_PALETTE[idx % DONUT_PALETTE.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#CBD5E1',
                        borderRadius: '8px',
                        fontSize: '12px',
                      }}
                      formatter={(value: unknown, _name, item) => {
                        const row = item?.payload as { total?: number; attritionRate?: number };
                        return [
                          `${Number(value)} exits (${row?.attritionRate?.toFixed(1) ?? '0.0'}% rate)`,
                          item?.name ?? 'Work Mode',
                        ];
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="sm:col-span-6 space-y-3">
                <div className="pb-2 border-b border-slate-100">
                  <p className="text-xs text-slate-500">Total Exits by Work Mode</p>
                  <p className="font-mono text-lg font-semibold text-[#0B1B34] tabular-nums">
                    {totalWorkModeExits.toLocaleString()} exits
                  </p>
                </div>
                <div className="space-y-2.5">
                  {charts.byWorkMode.map((mode, idx) => {
                    const share =
                      totalWorkModeExits > 0
                        ? ((mode.exits / totalWorkModeExits) * 100).toFixed(0)
                        : '0';
                    return (
                      <div
                        key={mode.name}
                        className="flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{
                              backgroundColor: DONUT_PALETTE[idx % DONUT_PALETTE.length],
                            }}
                            aria-hidden="true"
                          />
                          <span className="font-medium text-[#0B1B34] truncate">
                            {mode.name}
                          </span>
                        </div>
                        <div className="font-mono text-right tabular-nums shrink-0">
                          <span className="font-semibold text-[#0B1B34]">
                            {mode.attritionRate.toFixed(1)}%
                          </span>
                          <span className="text-slate-500 ml-1.5">
                            ({mode.exits} · {share}%)
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </ChartCard>

        {/* 5. Exit Reasons Analysis (Horizontal Ranked Bar Chart) */}
        <ChartCard
          index="Chart 05"
          subtitle="Departure Drivers"
          title="Exit Reasons Analysis"
          footnote="Ranks reported exit reasons among departing employees to isolate root causes."
        >
          {!charts.hasExitReasonData ? (
            <UnavailableNotice message="Exit_Reason values are not present for departed employees in this dataset or filter selection." />
          ) : (
            <ResponsiveContainer width="100%" height={275}>
              <BarChart
                data={charts.byExitReason.slice(0, 8)}
                layout="vertical"
                margin={{ top: 6, right: 24, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.slateGrid} horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: COLORS.slateAxis }}
                  axisLine={{ stroke: COLORS.slateGrid }}
                  tickLine={false}
                />
                <YAxis
                  dataKey="reason"
                  type="category"
                  width={150}
                  tick={{ fontSize: 11, fill: COLORS.navy, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F1F5F9' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#CBD5E1',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(value: unknown, _name, item) => {
                    const row = item?.payload as { sharePct?: number };
                    return [
                      `${Number(value)} exits (${row?.sharePct?.toFixed(1) ?? '0.0'}% of reasons)`,
                      'Exits',
                    ];
                  }}
                />
                <Bar dataKey="count" name="Exits" radius={[0, 4, 4, 0]} barSize={18}>
                  {charts.byExitReason.slice(0, 8).map((entry, idx) => (
                    <Cell
                      key={entry.reason}
                      fill={idx === 0 ? COLORS.navy : idx === 1 ? COLORS.blue : COLORS.teal}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* 6. Tenure vs Attrition Analysis (Area + Headcount Bar Composed Chart) */}
        <ChartCard
          index="Chart 06"
          subtitle="Employee Lifecycle"
          title="Tenure vs. Attrition Analysis"
          footnote="Shows whether shorter-tenure or longer-tenure cohorts carry a higher likelihood of leaving."
        >
          {!charts.hasTenureData ? (
            <UnavailableNotice message="Tenure_Years column is missing or blank in the active dataset." />
          ) : (
            <ResponsiveContainer width="100%" height={275}>
              <ComposedChart
                data={charts.byTenureGroup}
                margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="tenureAttrFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.teal} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={COLORS.teal} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={COLORS.slateGrid} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: COLORS.navy }}
                  axisLine={{ stroke: COLORS.slateGrid }}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="left"
                  unit="%"
                  tick={{ fontSize: 11, fill: COLORS.teal }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: COLORS.slateAxis }}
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
                  formatter={(value: unknown, name: unknown) => {
                    const label = String(name);
                    if (label === 'Attrition Rate') return [`${Number(value).toFixed(1)}%`, label];
                    return [Number(value).toLocaleString(), label];
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Bar
                  yAxisId="right"
                  dataKey="total"
                  name="Employees in Band"
                  fill={COLORS.slateBar}
                  radius={[4, 4, 0, 0]}
                  barSize={26}
                />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="attritionRate"
                  name="Attrition Rate"
                  stroke={COLORS.teal}
                  strokeWidth={2.5}
                  fill="url(#tenureAttrFill)"
                  dot={{ r: 4, fill: COLORS.teal, stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </section>
  );
}
