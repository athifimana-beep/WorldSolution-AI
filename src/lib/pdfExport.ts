import { jsPDF } from 'jspdf';
import { AGENT_DEFINITIONS, type PlatformStats, type ProblemRecord } from '../types/platform';

function wrapWrite(doc: jsPDF, text: string, x: number, y: number, maxWidth: number, lineHeight = 5.5): number {
  const lines = doc.splitTextToSize(text, maxWidth);
  for (const line of lines) {
    if (y > 276) {
      doc.addPage();
      y = 18;
    }
    doc.text(line, x, y);
    y += lineHeight;
  }
  return y;
}

export function exportProblemReportPdf(problem: ProblemRecord): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 18;

  // Header band
  doc.setFillColor(6, 11, 24);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(34, 211, 238);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('WORLD SOLUTION AI — INTELLIGENCE DOSSIER', 14, 12);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(problem.title.slice(0, 68), 14, 22);

  y = 40;
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  if (problem.isDemoData) {
    doc.setTextColor(180, 83, 9);
    doc.text('NOTICE: DEMONSTRATION DATA — NOT LIVE AI GENERATED.', 14, y);
    y += 7;
    doc.setTextColor(30, 41, 59);
  }

  doc.setFont('helvetica', 'normal');
  y = wrapWrite(
    doc,
    `Category: ${problem.category}  |  Location: ${problem.country} (${problem.region})  |  Stage: ${problem.lifecycleStatus}  |  Origin: ${problem.dataOrigin}`,
    14,
    y,
    182
  );
  y += 2;
  y = wrapWrite(doc, `Affected Community: ${problem.affectedCommunity}`, 14, y, 182);
  y += 4;

  // Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Executive Problem Brief', 14, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  y = wrapWrite(doc, problem.description, 14, y, 182);
  y += 4;

  // Orchestrator Synthesis
  if (problem.orchestratorPlan) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('2. Central Orchestrator Synthesis', 14, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    y = wrapWrite(doc, problem.orchestratorPlan.finalSynthesis || problem.orchestratorPlan.strategySummary, 14, y, 182);
    y += 3;
    if (problem.orchestratorPlan.conflictsDetected.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.text('Detected Trade-Offs / Conflicts:', 14, y);
      y += 5;
      doc.setFont('helvetica', 'normal');
      for (const c of problem.orchestratorPlan.conflictsDetected) {
        y = wrapWrite(doc, `- ${c}`, 16, y, 178);
      }
      y += 3;
    }
  }

  // Solutions
  if (problem.solutions.length > 0) {
    if (y > 235) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('3. Proposed Solution Concepts', 14, y);
    y += 6;
    doc.setFontSize(9.5);
    for (const sol of problem.solutions) {
      if (y > 250) {
        doc.addPage();
        y = 18;
      }
      doc.setFont('helvetica', 'bold');
      const selectedTag = sol.id === problem.selectedSolutionId ? ' [SELECTED FOR PILOT REVIEW]' : '';
      y = wrapWrite(doc, `${sol.name}${selectedTag}`, 14, y, 182);
      doc.setFont('helvetica', 'normal');
      y = wrapWrite(
        doc,
        `${sol.approachType} | Est. Cost: ${sol.estimatedCostRange} | Difficulty: ${sol.implementationDifficulty} | Evidence: ${sol.evidenceLevel}`,
        14,
        y,
        182
      );
      y = wrapWrite(doc, sol.description, 14, y, 182);
      y += 3;
    }
  }

  // Agent Outputs
  doc.addPage();
  y = 18;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('4. Ten-Agent Analysis Log', 14, y);
  y += 7;
  doc.setFontSize(9);
  for (const def of AGENT_DEFINITIONS) {
    const rec = problem.agents[def.id];
    if (y > 258) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    doc.text(`Agent ${def.code} — ${def.name} [${rec?.status ?? 'Idle'}]`, 14, y);
    y += 4.8;
    doc.setFont('helvetica', 'normal');
    y = wrapWrite(doc, rec?.summary || rec?.error || 'No output recorded yet.', 16, y, 178, 4.8);
    y += 3;
  }

  // Responsible AI Footer Disclosure
  if (y > 245) {
    doc.addPage();
    y = 18;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Responsible AI & Human Verification Notice', 14, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  wrapWrite(
    doc,
    'Simulated values and projected KPI targets are estimates, not measured real-world outcomes. This report does not constitute medical, legal, financial, engineering, or emergency-response authorization. Qualified human verification is required before field implementation.',
    14,
    y,
    182,
    4.5
  );

  const safeSlug = problem.id.replace(/[^a-zA-Z0-9_-]/g, '');
  doc.save(`world-solution-ai-${safeSlug}.pdf`);
}

export function exportImpactSummaryPdf(stats: PlatformStats, problems: ProblemRecord[]): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = 18;

  doc.setFillColor(6, 11, 24);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(34, 211, 238);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('WORLD SOLUTION AI — GLOBAL IMPACT REPORT', 14, 11);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text('Portfolio Summary & Verification Status', 14, 21);

  y = 38;
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9.5);
  if (stats.demoProblems > 0) {
    doc.setTextColor(180, 83, 9);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `DATA DISCLOSURE: Includes ${stats.demoProblems} demonstration challenge(s) and ${stats.liveProblems} user-submitted challenge(s).`,
      14,
      y
    );
    y += 7;
    doc.setTextColor(30, 41, 59);
  }

  doc.setFont('helvetica', 'normal');
  y = wrapWrite(doc, `Problems Submitted: ${stats.totalProblems}`, 14, y, 182);
  y = wrapWrite(doc, `Problems Analyzed by Multi-Agent Workflow: ${stats.problemsAnalyzed}`, 14, y, 182);
  y = wrapWrite(doc, `Distinct Solution Concepts Proposed: ${stats.solutionsProposed}`, 14, y, 182);
  y = wrapWrite(doc, `Approved for Pilot Testing: ${stats.approvedForPilot}`, 14, y, 182);
  y = wrapWrite(doc, `Undergoing Validation: ${stats.undergoingValidation}`, 14, y, 182);
  y = wrapWrite(doc, `Verified Successful Outcomes: ${stats.verifiedOutcomes} (never inflated with estimates)`, 14, y, 182);
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Tracked Challenges', 14, y);
  y += 6;
  doc.setFontSize(9);
  for (const p of problems) {
    if (y > 265) {
      doc.addPage();
      y = 18;
    }
    doc.setFont('helvetica', 'bold');
    y = wrapWrite(doc, `${p.title} [${p.isDemoData ? 'DEMO' : 'LIVE'}]`, 14, y, 182, 4.8);
    doc.setFont('helvetica', 'normal');
    y = wrapWrite(
      doc,
      `${p.category} · ${p.country} · Stage: ${p.lifecycleStatus} · Solutions: ${p.solutions.length}`,
      16,
      y,
      178,
      4.8
    );
    y += 2;
  }

  doc.save('world-solution-ai-impact-report.pdf');
}
