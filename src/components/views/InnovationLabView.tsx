import { useState } from 'react';
import { Check, ArrowRight, AlertTriangle } from 'lucide-react';
import type { AppView, ProblemRecord } from '../../types/platform';
import { selectSolution } from '../../lib/api';
import { DemoDataNotice } from '../StatusText';

interface InnovationLabViewProps {
  problems: ProblemRecord[];
  activeProblem: ProblemRecord | null;
  onSelectProblem: (id: string) => void;
  onProblemUpdated: (problem: ProblemRecord) => void;
  onNavigate: (view: AppView) => void;
}

export function InnovationLabView({
  problems,
  activeProblem,
  onSelectProblem,
  onProblemUpdated,
  onNavigate,
}: InnovationLabViewProps) {
  const [savingId, setSavingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!activeProblem) {
    return (
      <div className="rounded-xl border border-[#1C2A45] bg-[#0E172B] p-10 text-center space-y-2">
        <h1 className="text-xl font-semibold text-white">Innovation Laboratory</h1>
        <p className="text-sm text-slate-400">Select or analyze a problem first.</p>
      </div>
    );
  }

  const handleSelect = async (solutionId: string) => {
    setErrorMsg(null);
    setSavingId(solutionId);
    try {
      const updated = await selectSolution(activeProblem.id, solutionId);
      onProblemUpdated(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update selected concept.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1C2A45] pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold text-white">Innovation Laboratory</h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Compare distinct technological and non-technological solution concepts. Concepts remain
            proposals until backed by field validation and independent evidence.
          </p>
        </div>

        <select
          aria-label="Select challenge for Innovation Laboratory"
          value={activeProblem.id}
          onChange={(e) => onSelectProblem(e.target.value)}
          className="max-w-[280px] px-3 py-2 rounded-lg bg-[#0E172B] border border-[#293C5F] text-xs text-white truncate"
        >
          {problems.map((p) => (
            <option key={p.id} value={p.id}>
              [{p.isDemoData ? 'DEMO' : 'LIVE'}] {p.title}
            </option>
          ))}
        </select>
      </div>

      {activeProblem.isDemoData && <DemoDataNotice />}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3 rounded-lg border border-rose-500/40 bg-rose-950/35 text-xs text-rose-200"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          {errorMsg}
        </div>
      )}

      {activeProblem.solutions.length === 0 ? (
        <div className="rounded-xl border border-[#1C2A45] bg-[#0E172B] p-10 text-center space-y-3">
          <p className="text-sm text-slate-200 font-medium">No solution concepts generated yet</p>
          <p className="text-xs text-slate-400">
            Run the multi-agent orchestrator in the AI Command Center to generate at least three
            distinct solution concepts.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('command')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-400 text-[#060B18] text-xs font-semibold hover:bg-cyan-300 cursor-pointer"
          >
            Go to Command Center
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          {/* Solution Cards */}
          <div className="grid lg:grid-cols-3 gap-5 items-stretch">
            {activeProblem.solutions.map((sol) => {
              const isSelected = activeProblem.selectedSolutionId === sol.id;
              return (
                <article
                  key={sol.id}
                  className={`flex flex-col rounded-xl border bg-[#0E172B] p-6 space-y-4 transition-colors ${
                    isSelected ? 'border-cyan-400/75' : 'border-[#1C2A45]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-cyan-300 font-medium">{sol.approachType}</span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {sol.timeframeMonths} mo est.
                      </span>
                    </div>
                    <h2 className="text-lg font-semibold text-white leading-snug">{sol.name}</h2>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">{sol.description}</p>

                  <div className="space-y-1 pt-2 border-t border-[#1C2A45] text-xs">
                    <div className="text-slate-400">Innovation Factor</div>
                    <div className="text-slate-200 leading-relaxed">{sol.innovationFactor}</div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-[#1C2A45]">
                    <div>
                      <div className="text-slate-400">Estimated Cost</div>
                      <div className="text-white font-mono tabular-nums mt-0.5">
                        {sol.estimatedCostRange}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Difficulty</div>
                      <div className="text-white font-medium mt-0.5">
                        {sol.implementationDifficulty}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs space-y-1 pt-2 border-t border-[#1C2A45]">
                    <div className="text-slate-400">Evidence Status</div>
                    <div className="font-medium text-amber-200">{sol.evidenceLevel}</div>
                    <p className="text-slate-400 leading-relaxed">{sol.supportingEvidence}</p>
                  </div>

                  <div className="space-y-1.5 text-xs pt-2 border-t border-[#1C2A45]">
                    <div className="text-slate-300 font-medium">Key Benefits</div>
                    <ul className="space-y-1 text-slate-400 list-disc list-inside">
                      {sol.potentialBenefits.slice(0, 3).map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="text-slate-300 font-medium">Risks & Limitations</div>
                    <ul className="space-y-1 text-rose-200/85 list-disc list-inside">
                      {sol.risksAndLimitations.slice(0, 3).map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5 text-xs flex-1">
                    <div className="text-slate-300 font-medium">Validation Required</div>
                    <ul className="space-y-1 text-slate-400 list-disc list-inside">
                      {sol.validationRequirements.slice(0, 2).map((v, i) => (
                        <li key={i}>{v}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-4 border-t border-[#1C2A45] flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={savingId === sol.id}
                      onClick={() => void handleSelect(sol.id)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-cyan-400/15 border border-cyan-400/60 text-cyan-200'
                          : 'bg-cyan-400 text-[#060B18] hover:bg-cyan-300'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Selected for Pilot Development
                        </>
                      ) : savingId === sol.id ? (
                        'Saving…'
                      ) : (
                        'Select for Further Development'
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Comparison Matrix */}
          <section className="rounded-xl border border-[#1C2A45] bg-[#0E172B] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#1C2A45] flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-white">Side-by-Side Comparison Matrix</h2>
              <button
                type="button"
                onClick={() => onNavigate('simulation')}
                className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Open Simulation Center
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0A1122] text-slate-400 border-b border-[#1C2A45]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Concept</th>
                    <th className="py-3 px-4 font-medium">Approach</th>
                    <th className="py-3 px-4 font-medium">Cost Range (Est.)</th>
                    <th className="py-3 px-4 font-medium">Difficulty</th>
                    <th className="py-3 px-4 font-medium">Timeline</th>
                    <th className="py-3 px-4 font-medium">Evidence Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C2A45]">
                  {activeProblem.solutions.map((s) => (
                    <tr key={s.id} className="hover:bg-[#121E36]/60">
                      <td className="py-3 px-4 font-medium text-white">
                        {s.name}
                        {s.id === activeProblem.selectedSolutionId && (
                          <span className="ml-2 text-cyan-300 font-mono text-[11px]">(Selected)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{s.approachType}</td>
                      <td className="py-3 px-4 text-slate-200 font-mono tabular-nums whitespace-nowrap">
                        {s.estimatedCostRange}
                      </td>
                      <td className="py-3 px-4 text-slate-300">{s.implementationDifficulty}</td>
                      <td className="py-3 px-4 text-slate-300 font-mono tabular-nums whitespace-nowrap">
                        {s.timeframeMonths} mo
                      </td>
                      <td className="py-3 px-4 text-amber-200 whitespace-nowrap">{s.evidenceLevel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
