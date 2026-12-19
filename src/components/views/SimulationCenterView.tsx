import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import type { ProblemRecord } from '../../types/platform';
import { DemoDataNotice } from '../StatusText';

interface SimulationCenterViewProps {
  problems: ProblemRecord[];
  activeProblem: ProblemRecord | null;
  onSelectProblem: (id: string) => void;
}

export function SimulationCenterView({
  problems,
  activeProblem,
  onSelectProblem,
}: SimulationCenterViewProps) {
  const [adoptionFactor, setAdoptionFactor] = useState<number>(100); // % of modeled execution fidelity
  const [maintenanceFactor, setMaintenanceFactor] = useState<number>(100); // % of O&M discipline

  const sim = activeProblem?.simulation;

  const adjustedTimeline = useMemo(() => {
    if (!sim) return [];
    const combinedEfficiency = Math.max(0.25, Math.min(1.15, (adoptionFactor / 100) * (0.55 + (maintenanceFactor / 100) * 0.45)));
    return sim.timeline.map((pt) => {
      const propDelta = pt.proposed - pt.baseline;
      const altDelta = pt.alternative - pt.baseline;
      return {
        period: pt.period,
        baseline: Math.round(pt.baseline * 10) / 10,
        proposed: Math.max(0, Math.round((pt.baseline + propDelta * combinedEfficiency) * 10) / 10),
        alternative: Math.max(0, Math.round((pt.baseline + altDelta * Math.min(1.05, combinedEfficiency)) * 10) / 10),
      };
    });
  }, [sim, adoptionFactor, maintenanceFactor]);

  if (!activeProblem) {
    return (
      <div className="rounded-xl border border-[#1C2A45] bg-[#0E172B] p-10 text-center space-y-2">
        <h1 className="text-xl font-semibold text-white">Solution Simulation Center</h1>
        <p className="text-sm text-slate-400">Select a challenge to explore scenario comparisons.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1C2A45] pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold text-white">
            Solution Simulation Center
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Compare baseline, proposed, and alternative scenarios under adjustable adoption and
            maintenance assumptions.
          </p>
        </div>

        <select
          aria-label="Select challenge for Simulation Center"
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

      {/* Explicit Estimate Banner */}
      <div
        role="note"
        className="flex items-start gap-3 px-4 py-3 rounded-lg border border-amber-500/35 bg-amber-950/35 text-xs text-amber-100"
      >
        <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <span className="font-semibold font-mono text-amber-200">
            SIMULATED ESTIMATES — NOT MEASURED REAL-WORLD RESULTS.
          </span>{' '}
          {sim?.disclaimer || 'Adjust sliders below to stress-test modeled assumptions before committing to a pilot.'}
        </div>
      </div>

      {activeProblem.isDemoData && <DemoDataNotice />}

      {!sim ? (
        <div className="rounded-xl border border-[#1C2A45] bg-[#0E172B] p-10 text-center text-sm text-slate-400">
          No simulation model is attached yet. Run the orchestrator from the AI Command Center to generate scenario projections.
        </div>
      ) : (
        <>
          {/* Interactive Controls + Chart */}
          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-4 rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 space-y-6 flex flex-col justify-between">
              <div className="space-y-5">
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-white">Sensitivity Assumptions</h2>
                  <p className="text-xs text-slate-400">
                    Explore how implementation quality shifts the illustrative scenario curve.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="sim-adoption" className="text-slate-200 font-medium">
                      Community Adoption & Training
                    </label>
                    <span className="font-mono text-cyan-300 tabular-nums">{adoptionFactor}%</span>
                  </div>
                  <input
                    id="sim-adoption"
                    type="range"
                    min={30}
                    max={115}
                    step={5}
                    value={adoptionFactor}
                    onChange={(e) => setAdoptionFactor(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="sim-maint" className="text-slate-200 font-medium">
                      Maintenance Reserve Discipline
                    </label>
                    <span className="font-mono text-cyan-300 tabular-nums">{maintenanceFactor}%</span>
                  </div>
                  <input
                    id="sim-maint"
                    type="range"
                    min={20}
                    max={115}
                    step={5}
                    value={maintenanceFactor}
                    onChange={(e) => setMaintenanceFactor(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setAdoptionFactor(100);
                  setMaintenanceFactor(100);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#293C5F] text-xs font-medium text-slate-200 hover:bg-[#121E36] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset Assumptions
              </button>
            </div>

            <div className="lg:col-span-8 rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 space-y-4">
              <div className="space-y-0.5">
                <h2 className="text-base font-semibold text-white">{sim.label}</h2>
                <p className="text-xs text-slate-400">
                  {sim.metricLabel} ({sim.metricUnit}) · Estimate only
                </p>
              </div>

              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={adjustedTimeline} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1C2A45" />
                    <XAxis dataKey="period" stroke="#94A3B8" tick={{ fontSize: 12 }} />
                    <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A1122',
                        border: '1px solid #293C5F',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#F1F5F9',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="baseline"
                      name="Baseline (Est.)"
                      stroke="#94A3B8"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="proposed"
                      name="Proposed Solution (Est.)"
                      stroke="#22D3EE"
                      strokeWidth={2.5}
                      dot={{ r: 3.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="alternative"
                      name="Alternative Scenario (Est.)"
                      stroke="#FBBF24"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Scenario Comparison Cards */}
          <div className="grid lg:grid-cols-3 gap-5 items-stretch">
            {sim.scenarios.map((sc) => (
              <article
                key={sc.id}
                className={`rounded-xl border bg-[#0E172B] p-6 space-y-4 flex flex-col ${
                  sc.id === 'proposed' ? 'border-cyan-400/55' : 'border-[#1C2A45]'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-xs font-mono text-slate-400 uppercase tracking-wide">
                    {sc.id === 'baseline'
                      ? 'Baseline'
                      : sc.id === 'proposed'
                        ? 'Proposed Path'
                        : 'Alternative Path'}{' '}
                    · Estimate
                  </div>
                  <h3 className="text-base font-semibold text-white">{sc.label}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{sc.summary}</p>
                </div>

                <div className="space-y-2.5 text-xs border-t border-[#1C2A45] pt-3 flex-1">
                  <div>
                    <span className="text-slate-400">Estimated Cost: </span>
                    <span className="text-white font-mono">{sc.estimatedCostUsd}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Projected Outcome (Est.): </span>
                    <span className="text-slate-200">{sc.projectedOutcome}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Environmental Implication: </span>
                    <span className="text-slate-200">{sc.environmentalImplication}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Social Impact: </span>
                    <span className="text-slate-200">{sc.socialImpactSummary}</span>
                  </div>
                  <div>
                    <div className="text-slate-400 mb-1">Key Risks</div>
                    <ul className="list-disc list-inside text-rose-200/85 space-y-0.5">
                      {sc.keyRisks.map((rk, i) => (
                        <li key={i}>{rk}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#1C2A45] text-[11px] text-amber-200/90">
                  {sc.confidenceNote}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
