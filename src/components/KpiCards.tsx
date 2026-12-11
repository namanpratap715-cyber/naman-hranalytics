import { KPIMetrics } from '../types/hr';

interface KpiCardsProps {
  kpis: KPIMetrics;
}

export function KpiCards({ kpis }: KpiCardsProps) {
  const exitBreakdown =
    kpis.voluntaryExits + kpis.involuntaryExits > 0
      ? `${kpis.voluntaryExits.toLocaleString()} voluntary · ${kpis.involuntaryExits.toLocaleString()} involuntary`
      : `${kpis.retentionRate.toFixed(1)}% workforce retained`;

  const leaverTenureDisplay =
    kpis.avgTenureOfLeavers !== null ? `${kpis.avgTenureOfLeavers.toFixed(1)} yrs` : 'N/A';

  const leaverTenureNote =
    kpis.avgTenureOfLeavers !== null
      ? kpis.avgTenureOfActive !== null
        ? `Active staff avg: ${kpis.avgTenureOfActive.toFixed(1)} yrs (${kpis.leaversWithTenureCount} leavers measured)`
        : `Computed across ${kpis.leaversWithTenureCount} leavers with Tenure_Years`
      : 'Tenure_Years not available for leavers in this selection';

  const rateHighlightClass =
    kpis.attritionRate >= 18
      ? 'text-red-700'
      : kpis.attritionRate >= 12
      ? 'text-blue-700'
      : 'text-teal-700';

  const cards = [
    {
      label: 'Total Headcount',
      value: kpis.totalHeadcount.toLocaleString(),
      secondary: `${kpis.activeHeadcount.toLocaleString()} active · ${kpis.retentionRate.toFixed(1)}% retention`,
      accentClass: 'text-[#0B1B34]',
    },
    {
      label: 'Total Exits',
      value: kpis.totalExits.toLocaleString(),
      secondary: exitBreakdown,
      accentClass: 'text-[#0B1B34]',
    },
    {
      label: 'Attrition Rate',
      value: `${kpis.attritionRate.toFixed(1)}%`,
      secondary: kpis.denominatorDescription,
      accentClass: rateHighlightClass,
    },
    {
      label: 'Average Tenure of Leavers',
      value: leaverTenureDisplay,
      secondary: leaverTenureNote,
      accentClass: 'text-teal-700',
    },
  ];

  return (
    <section aria-label="TalentTrack Key Performance Indicators">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((card) => (
          <article
            key={card.label}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4 transition-colors hover:border-slate-300"
          >
            <h3 className="text-sm font-medium text-slate-600">{card.label}</h3>
            <div>
              <p
                className={`font-mono text-3xl font-semibold tracking-tight tabular-nums ${card.accentClass}`}
              >
                {card.value}
              </p>
              <p className="mt-2 text-xs text-slate-500 leading-relaxed tabular-nums">
                {card.secondary}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
