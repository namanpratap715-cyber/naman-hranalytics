import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BusinessStoryBundle,
  ChartDataBundle,
  FilterState,
  KPIMetrics,
} from '../types/hr';

function getDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export function generateTalentTrackPDFReport(
  kpis: KPIMetrics,
  charts: ChartDataBundle,
  story: BusinessStoryBundle,
  filters: FilterState,
  datasetLabel: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;

  const navy: [number, number, number] = [11, 27, 52];
  const teal: [number, number, number] = [13, 148, 136];
  const blue: [number, number, number] = [29, 78, 216];
  const slateText: [number, number, number] = [51, 65, 85];
  const mutedText: [number, number, number] = [100, 116, 139];
  const lightSurface: [number, number, number] = [244, 247, 250];
  const borderGray: [number, number, number] = [226, 232, 240];

  // Header Banner
  doc.setFillColor(...navy);
  doc.rect(0, 0, pageWidth, 100, 'F');
  doc.setFillColor(...teal);
  doc.rect(0, 100, pageWidth, 3, 'F');

  // Logo Mark
  doc.setFillColor(...teal);
  doc.roundedRect(margin, 26, 26, 26, 4, 4, 'F');
  doc.setFillColor(255, 255, 255);
  doc.rect(margin + 6, 40, 4, 7, 'F');
  doc.rect(margin + 11.5, 35, 4, 12, 'F');
  doc.rect(margin + 17, 31, 4, 16, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('TalentTrack', margin + 36, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text('HR Attrition & Workforce Analytics', margin + 36, 52);

  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text('Turning Workforce Data into Smarter Retention Decisions', margin, 78);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('BUSINESS STORYTELLING REPORT', pageWidth - margin, 36, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`Generated: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}`, pageWidth - margin, 50, { align: 'right' });
  doc.text(`Dataset: ${datasetLabel.slice(0, 42)}`, pageWidth - margin, 63, { align: 'right' });
  doc.text(
    `Filters: Dept=${filters.department} | Level=${filters.jobLevel} | Loc=${filters.location}`,
    pageWidth - margin,
    76,
    { align: 'right' }
  );

  // KPI Cards
  let y = 124;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...navy);
  doc.text('Dashboard Key Performance Indicators', margin, y);
  y += 14;

  const cardGap = 10;
  const cardWidth = (contentWidth - cardGap * 3) / 4;
  const cardHeight = 66;

  const kpiCards = [
    {
      label: 'Total Headcount',
      value: kpis.totalHeadcount.toLocaleString(),
      sub: `${kpis.activeHeadcount.toLocaleString()} active staff`,
      color: navy,
    },
    {
      label: 'Total Exits',
      value: kpis.totalExits.toLocaleString(),
      sub: `${kpis.retentionRate.toFixed(1)}% retention`,
      color: [220, 38, 38] as [number, number, number],
    },
    {
      label: 'Attrition Rate',
      value: `${kpis.attritionRate.toFixed(1)}%`,
      sub: `${kpis.totalExits} / ${kpis.totalHeadcount} headcount`,
      color: blue,
    },
    {
      label: 'Avg Tenure (Leavers)',
      value: kpis.avgTenureOfLeavers !== null ? `${kpis.avgTenureOfLeavers.toFixed(1)} yrs` : 'N/A',
      sub: kpis.avgTenureOfActive !== null ? `Active avg: ${kpis.avgTenureOfActive.toFixed(1)} yrs` : 'Leaver tenure',
      color: teal,
    },
  ];

  kpiCards.forEach((card, i) => {
    const x = margin + i * (cardWidth + cardGap);
    doc.setFillColor(...lightSurface);
    doc.setDrawColor(...borderGray);
    doc.roundedRect(x, y, cardWidth, cardHeight, 4, 4, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...mutedText);
    doc.text(card.label, x + 10, y + 17);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...card.color);
    doc.text(card.value, x + 10, y + 38);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...slateText);
    doc.text(card.sub, x + 10, y + 54);
  });

  y += cardHeight + 22;

  // Executive Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...navy);
  doc.text('Executive Summary', margin, y);
  y += 12;

  const execRows = [
    ['Workforce Situation', story.executiveSummary.workforceSituation],
    ['Attrition Pattern', story.executiveSummary.attritionPattern],
    ['Most Important Finding', story.executiveSummary.topFinding],
    ['Recommended HR Action', story.executiveSummary.recommendedAction],
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Dimension', 'Summary']],
    body: execRows,
    headStyles: { fillColor: navy, textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: slateText },
    columnStyles: { 0: { cellWidth: 130, fontStyle: 'bold', textColor: navy } },
    alternateRowStyles: { fillColor: lightSurface },
  });

  // @ts-expect-error jspdf-autotable dynamic field
  y = (doc.lastAutoTable?.finalY ?? y + 120) + 20;

  // Business Storytelling - Context, Insight & Action
  if (y > pageHeight - 180) {
    doc.addPage();
    y = 48;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...navy);
  doc.text('Business Storytelling – Context, Insight & Action', margin, y);
  y += 12;

  if (story.storyCards.length > 0) {
    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Theme', 'Context', 'Insight', 'Action']],
      body: story.storyCards.map((c) => [c.title, c.context, c.insight, c.action]),
      headStyles: { fillColor: teal, textColor: [255, 255, 255], fontSize: 8 },
      bodyStyles: { fontSize: 7.8, textColor: slateText },
      columnStyles: { 0: { cellWidth: 85, fontStyle: 'bold', textColor: navy } },
      alternateRowStyles: { fillColor: lightSurface },
    });
  }

  // Page for Analytical Tables & Recommendations
  doc.addPage();
  y = 48;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...navy);
  doc.text('HR Recommendations (Data-Backed)', margin, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Priority', 'Focus Area', 'Recommendation', 'Supporting Evidence']],
    body: story.recommendations.map((r) => [
      r.priority,
      r.focusArea,
      r.recommendation,
      r.supportingEvidence,
    ]),
    headStyles: { fillColor: blue, textColor: [255, 255, 255], fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: slateText },
    columnStyles: {
      0: { cellWidth: 62, fontStyle: 'bold' },
      1: { cellWidth: 95, fontStyle: 'bold', textColor: navy },
    },
    alternateRowStyles: { fillColor: lightSurface },
  });

  // @ts-expect-error jspdf-autotable dynamic field
  y = (doc.lastAutoTable?.finalY ?? y + 120) + 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...navy);
  doc.text('Attrition Breakdown by Department', margin, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Department', 'Headcount', 'Active', 'Exits', 'Attrition Rate']],
    body: charts.byDepartment.map((d) => [
      d.name,
      d.total.toLocaleString(),
      d.active.toLocaleString(),
      d.exits.toLocaleString(),
      `${d.attritionRate.toFixed(1)}%`,
    ]),
    headStyles: { fillColor: navy, textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: slateText },
    columnStyles: {
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: { fillColor: lightSurface },
  });

  // @ts-expect-error jspdf-autotable dynamic field
  y = (doc.lastAutoTable?.finalY ?? y + 120) + 20;

  if (charts.byExitReason.length > 0) {
    if (y > pageHeight - 160) {
      doc.addPage();
      y = 48;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...navy);
    doc.text('Top Exit Reasons Analysis', margin, y);
    y += 10;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Exit Reason', 'Exits', 'Share of Recorded Reasons']],
      body: charts.byExitReason.map((r) => [
        r.reason,
        r.count.toLocaleString(),
        `${r.sharePct.toFixed(1)}%`,
      ]),
      headStyles: { fillColor: teal, textColor: [255, 255, 255], fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5, textColor: slateText },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right', fontStyle: 'bold' },
      },
      alternateRowStyles: { fillColor: lightSurface },
    });
  }

  // TalentTrack footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...borderGray);
    doc.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...mutedText);
    doc.text(
      'TalentTrack – HR Attrition & Workforce Analytics · Business Storytelling & Retention Insights',
      margin,
      pageHeight - 22
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 22, {
      align: 'right',
    });
  }

  doc.save(`TalentTrack_HR_Attrition_Report_${getDateStamp()}.pdf`);
}
