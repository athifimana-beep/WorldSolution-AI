import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, FileDown, ShieldCheck, AlertTriangle } from 'lucide-react';
import { AGENT_DEFINITIONS, type ProblemRecord } from '../../types/platform';
import { exportProblemReportPdf } from '../../lib/pdfExport';
import { AgentStatusLabel, DemoDataNotice } from '../StatusText';

interface PresentationModeViewProps {
  problems: ProblemRecord[];
  activeProblem: ProblemRecord | null;
  onSelectProblem: (id: string) => void;
}

const SLIDE_TITLES = [
  '01. Real Global Problem',
  '02. Evidence-Based Research',
  '03. Root-Cause Identification',
  '04. Multi-Agent Collaboration',
  '05. Three Solution Concepts',
  '06. Feasibility Evaluation',
  '07. Comparative Simulation',
  '08. Implementation Roadmap',
  '09. Impact Measurement',
  '10. Human Verification Gate',
];

export function PresentationModeView({
  problems,
  activeProblem,
  onSelectProblem,
}: PresentationModeViewProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setStep((s) => Math.min(9, s + 1));
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!activeProblem) {
    return (
      <div className="rounded-xl border border-[#1C2A45] bg-[#0E172B] p-10 text-center space-y-2">
        <h1 className="text-xl font-semibold text-white">Competition Presentation Mode</h1>
        <p className="text-sm text-slate-400">No challenge available for presentation.</p>
      </div>
    );
  }

  const evidenceAgent = activeProblem.agents['agent-02-evidence'];
  const validationAgent = activeProblem.agents['agent-05-validation'];
  const resourceAgent = activeProblem.agents['agent-07-resources'];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1C2A45] pb-5">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-cyan-300">
            Competition Judge Walkthrough · Two-Minute Narrative
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-white">
            Presentation Mode
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Choose challenge to present"
            value={activeProblem.id}
            onChange={(e) => {
              onSelectProblem(e.target.value);
              setStep(0);
            }}
            className="max-w-[260px] px-3 py-2 rounded-lg bg-[#0E172B] border border-[#293C5F] text-xs text-white truncate"
          >
            {problems.map((p) => (
              <option key={p.id} value={p.id}>
                [{p.isDemoData ? 'DEMO' : 'LIVE'}] {p.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => exportProblemReportPdf(activeProblem)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#293C5F] bg-[#0E172B] text-xs font-medium text-slate-100 hover:bg-[#121E36] cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
            Export PDF
          </button>
        </div>
      </div>

      {activeProblem.isDemoData && <DemoDataNotice />}

      {/* Step Selector Rail */}
      <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-1.5">
        {SLIDE_TITLES.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`px-2 py-2 rounded-lg text-[11px] font-mono tabular-nums border transition-colors cursor-pointer truncate ${
              step === idx
                ? 'bg-cyan-400 text-[#060B18] border-cyan-300 font-semibold'
                : idx < step
                  ? 'bg-[#121E36] text-cyan-200 border-[#293C5F]'
                  : 'bg-[#0E172B] text-slate-400 border-[#1C2A45] hover:text-white'
            }`}
            title={label}
          >
            {String(idx + 1).padStart(2, '0')}
          </button>
        ))}
      </div>

      {/* Main Slide Canvas */}
      <section className="rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 sm:p-10 min-h-[380px] flex flex-col justify-between space-y-8">
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 border-b border-[#1C2A45] pb-4">
            <span className="font-mono text-cyan-300">{SLIDE_TITLES[step]}</span>
            <span>
              {activeProblem.country} · {activeProblem.category}
            </span>
          </div>

          {step === 0 && (
            <div className="space-y-4 max-w-3xl">
              <h2 className="text-2xl sm:text-3xl font-semibold text-white leading-tight">
                {activeProblem.title}
              </h2>
              <p className="text-base text-slate-300 leading-relaxed">
                {activeProblem.description}
              </p>
              <div className="pt-2 text-sm text-cyan-200">
                Affected Community: <span className="text-slate-200">{activeProblem.affectedCommunity}</span>
              </div>
              <p className="text-xs text-slate-400 italic pt-2">
                &ldquo;Technology should not merely explain the world&apos;s problems. It should help
                humanity discover and validate better ways to solve them.&rdquo;
              </p>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4 max-w-3xl">
              <h2 className="text-2xl font-semibold text-white">Evidence Separation & Sources</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {evidenceAgent?.summary || 'No evidence output recorded yet.'}
              </p>
              {evidenceAgent?.citations?.length ? (
                <ul className="space-y-2 pt-2 border-t border-[#1C2A45] text-xs">
                  {evidenceAgent.citations.map((c, i) => (
                    <li key={i} className="text-slate-200">
                      <span className="font-medium text-cyan-300">{c.title}</span> — {c.summary}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-amber-300">
                  No external URLs fabricated. Field verification is flagged prior to deployment.
                </p>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="grid sm:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h2 className="text-xl font-semibold text-white">Visible Symptoms</h2>
                <ul className="space-y-2 text-sm text-rose-200/90 list-disc list-inside">
                  {(activeProblem.rootCauseGraph?.symptomsSummary ?? ['Run analysis to map symptoms.']).map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-3">
                <h2 className="text-xl font-semibold text-white">Structural Root Causes</h2>
                <ul className="space-y-2 text-sm text-cyan-200 list-disc list-inside">
                  {(activeProblem.rootCauseGraph?.rootCausesSummary ?? ['Run analysis to map structural roots.']).map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-white">
                Ten Autonomous Agents — Phased Collaboration
              </h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {AGENT_DEFINITIONS.map((def) => (
                  <div
                    key={def.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-[#0A1122] border border-[#1C2A45] text-xs"
                  >
                    <span className="text-slate-100 font-medium truncate">
                      <span className="font-mono text-cyan-300 mr-2">{def.code}</span>
                      {def.name}
                    </span>
                    <AgentStatusLabel status={activeProblem.agents[def.id]?.status ?? 'Idle'} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-white">Three Distinct Solution Pathways</h2>
              <div className="grid md:grid-cols-3 gap-4">
                {activeProblem.solutions.slice(0, 3).map((sol) => (
                  <div
                    key={sol.id}
                    className={`p-4 rounded-lg border bg-[#0A1122] space-y-2 ${
                      sol.id === activeProblem.selectedSolutionId
                        ? 'border-cyan-400/70'
                        : 'border-[#1C2A45]'
                    }`}
                  >
                    <div className="text-xs text-cyan-300">{sol.approachType}</div>
                    <div className="text-sm font-semibold text-white">{sol.name}</div>
                    <div className="text-xs font-mono text-slate-300">{sol.estimatedCostRange}</div>
                    <p className="text-xs text-slate-400 leading-relaxed">{sol.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <h2 className="text-xl font-semibold text-white">Scientific Plausibility</h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {validationAgent?.summary || 'Pending Agent 05 validation.'}
                </p>
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-semibold text-white">Resource Realism</h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {resourceAgent?.summary || 'Pending Agent 07 resource assessment.'}
                </p>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-semibold text-white">Comparative Scenario Estimates</h2>
                <span className="text-xs font-mono text-amber-300">
                  ESTIMATES ONLY — NOT MEASURED OUTCOMES
                </span>
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                {(activeProblem.simulation?.scenarios ?? []).map((sc) => (
                  <div key={sc.id} className="p-4 rounded-lg bg-[#0A1122] border border-[#1C2A45] space-y-2 text-xs">
                    <div className="font-semibold text-white text-sm">{sc.label}</div>
                    <div className="text-cyan-300 font-mono">{sc.estimatedCostUsd}</div>
                    <p className="text-slate-300 leading-relaxed">{sc.projectedOutcome}</p>
                    <p className="text-amber-200/80">{sc.confidenceNote}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-white">Phased Pilot Implementation Roadmap</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {(activeProblem.implementationPlan?.phases ?? []).map((ph) => (
                  <div key={ph.phase} className="p-4 rounded-lg bg-[#0A1122] border border-[#1C2A45] space-y-2 text-xs">
                    <div className="font-mono text-cyan-300">
                      {ph.phase} · {ph.duration}
                    </div>
                    <div className="font-semibold text-white text-sm">{ph.title}</div>
                    <p className="text-slate-300 leading-relaxed">{ph.pilotMilestone}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-4">
              <h2 className="text-2xl font-semibold text-white">Impact Measurement Methodology</h2>
              <div className="divide-y divide-[#1C2A45] border border-[#1C2A45] rounded-lg bg-[#0A1122]">
                {activeProblem.impactIndicators.map((ind, i) => (
                  <div key={i} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-white">{ind.indicator}</div>
                      <div className="text-slate-400">{ind.measurementMethod}</div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-amber-200">Target (Est.): {ind.targetEstimate}</div>
                      <div className="text-slate-400">
                        Measured: {ind.measuredOutcome ?? 'Pending pilot'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 9 && (
            <div className="space-y-4 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-amber-300 text-xs font-mono">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                Risk Profile: {activeProblem.ethicsReview?.overallRiskLevel ?? 'Moderate'} · Human Review Mandatory
              </div>
              <h2 className="text-2xl font-semibold text-white">
                Responsible AI & Human Verification Gate
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {activeProblem.ethicsReview?.decisionRationale ||
                  'All high-impact recommendations remain advisory only and require qualified human authorization before real-world action.'}
              </p>
              <div className="p-4 rounded-lg bg-[#0A1122] border border-[#1C2A45] text-xs text-slate-300 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Privacy Safeguard: {activeProblem.ethicsReview?.privacyGuidance ?? 'Aggregate metrics only; no private personal data collected.'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Navigation Footer */}
        <div className="flex items-center justify-between gap-4 pt-5 border-t border-[#1C2A45]">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#293C5F] text-xs font-medium text-slate-100 hover:bg-[#121E36] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Previous Step
          </button>

          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {step + 1} / {SLIDE_TITLES.length}
          </span>

          <button
            type="button"
            disabled={step === SLIDE_TITLES.length - 1}
            onClick={() => setStep((s) => Math.min(SLIDE_TITLES.length - 1, s + 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-400 text-[#060B18] text-xs font-semibold hover:bg-cyan-300 disabled:opacity-40 cursor-pointer"
          >
            Next Step
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
