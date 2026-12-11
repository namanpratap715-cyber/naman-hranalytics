import { ArrowUpRight, CheckCircle2, Compass, Lightbulb, Target } from 'lucide-react';
import { BusinessStoryBundle } from '../types/hr';

interface BusinessStorySectionProps {
  story: BusinessStoryBundle;
  onDownloadPdf: () => void;
}

export function BusinessStorySection({
  story,
  onDownloadPdf,
}: BusinessStorySectionProps) {
  if (story.storyCards.length === 0 && story.keyFindings.length === 0) {
    return (
      <section
        aria-label="Business Storytelling – Context, Insight & Action"
        className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2"
      >
        <h2 className="font-display text-lg font-bold text-[#0B1B34]">
          Business Storytelling – Context, Insight & Action
        </h2>
        <p className="text-sm text-slate-500">
          No active employee records or exits match the current filter selection. Reset filters or upload a dataset to generate data-backed insights.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Business Storytelling – Context, Insight & Action"
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-teal-700">
            TalentTrack Business Storytelling
          </p>
          <h2 className="font-display text-xl font-bold text-[#0B1B34] tracking-tight mt-0.5">
            Business Storytelling – Context, Insight & Action
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Every finding and HR recommendation below is dynamically derived from statistically observed patterns in the active dataset.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadPdf}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Export Storytelling Brief (PDF)</span>
          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Multi-Finding Context, Insight & Action Cards */}
      <div className="space-y-4">
        {story.storyCards.map((card, idx) => (
          <article
            key={card.id}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-100">
              <h3 className="font-display text-base font-bold text-[#0B1B34]">
                0{idx + 1}. {card.title}
              </h3>
              <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                {card.metricCallout}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0B1B34]">
                  <Compass className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                  <span>Context</span>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{card.context}</p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                  <Lightbulb className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
                  <span>Insight</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{card.insight}</p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
                  <Target className="w-3.5 h-3.5 text-teal-600" aria-hidden="true" />
                  <span>Action</span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{card.action}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Key Business Findings & HR Recommendations Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Key Business Findings */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-display text-base font-bold text-[#0B1B34]">
              Key Business Findings
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Most impactful workforce patterns confirmed by the active dataset.
            </p>
          </div>

          <ul className="divide-y divide-slate-100">
            {story.keyFindings.map((item, idx) => (
              <li key={item.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-teal-700">0{idx + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.category}</span>
                </div>
                <p className="text-sm font-semibold text-[#0B1B34] leading-snug">
                  {item.headline}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">{item.evidence}</p>
              </li>
            ))}
          </ul>
        </div>

        {/* HR Recommendations */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-display text-base font-bold text-[#0B1B34]">
              HR Recommendations
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Practical, data-backed retention initiatives supported directly by observed dataset evidence.
            </p>
          </div>

          <ul className="divide-y divide-slate-100">
            {story.recommendations.map((rec) => (
              <li key={rec.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" aria-hidden="true" />
                    <span className="font-display text-sm font-semibold text-[#0B1B34]">
                      {rec.focusArea}
                    </span>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      rec.priority === 'High Priority' ? 'text-red-700' : 'text-blue-700'
                    }`}
                  >
                    {rec.priority}
                  </span>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed pl-6">
                  {rec.recommendation}
                </p>
                <p className="text-xs text-slate-500 leading-relaxed pl-6">
                  Supporting evidence: {rec.supportingEvidence}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
