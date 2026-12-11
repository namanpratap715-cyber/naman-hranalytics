import { ExecutiveSummaryData } from '../types/hr';

interface ExecutiveSummaryProps {
  summary: ExecutiveSummaryData;
  isSample: boolean;
}

export function ExecutiveSummary({ summary, isSample }: ExecutiveSummaryProps) {
  const blocks = [
    { label: '01. Overall Workforce Situation', text: summary.workforceSituation },
    { label: '02. Overall Attrition Pattern', text: summary.attritionPattern },
    { label: '03. Most Important Finding', text: summary.topFinding },
    { label: '04. Recommended HR Action', text: summary.recommendedAction },
  ];

  return (
    <section
      aria-label="Executive Summary"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1B34] tracking-tight">
            Executive Summary
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Dynamically synthesized from the active dataset and filter selection.
          </p>
        </div>
        <span className="text-xs font-medium text-slate-500">
          {isSample ? 'Source: Sample Preview Dataset' : 'Source: Uploaded Workforce Dataset'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {blocks.map((block) => (
          <div key={block.label} className="space-y-1.5">
            <h3 className="font-display text-xs font-semibold text-teal-700 tracking-wide">
              {block.label}
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">{block.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
