import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { FileDown, AlertTriangle } from 'lucide-react';
import type { PlatformStats, ProblemRecord } from '../../types/platform';
import { exportImpactSummaryPdf } from '../../lib/pdfExport';
import { DemoDataNotice } from '../StatusText';

interface ImpactViewProps {
  stats: PlatformStats | null;
  problems: ProblemRecord[];
  activeProblem: ProblemRecord | null;
  onSelectProblem: (id: string) => void;
}

export function ImpactView({
  stats,
  problems,
  activeProblem,
  onSelectProblem,
}: ImpactViewProps) {
  if (!stats) {
    return (
      <div className="rounded-xl border border-[#1C2A45] bg-[#0E172B] p-10 text-center text-sm text-slate-400">
        Loading impact intelligence records…
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1C2A45] pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold text-white">
            Global Impact Intelligence
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">
            Measures actual stored pipeline progress. Proposed or simulated solutions are never
            counted as verified implemented successes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportImpactSummaryPdf(stats, problems)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-400 text-[#060B18] text-xs font-semibold hover:bg-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileDown className="w-4 h-4" aria-hidden="true" />
          Download Impact PDF Report
        </button>
      </div>

      {stats.isMixedDemoData && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg border border-amber-500/35 bg-amber-950/30 text-xs text-amber-100">
          <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Portfolio includes <span className="font-mono">{stats.demoProblems}</span> demonstration
            sample challenge(s) and <span className="font-mono">{stats.liveProblems}</span>{' '}
            user-submitted record(s). Verified Successful Outcomes remains strictly{' '}
            <span className="font-mono">{stats.verifiedOutcomes}</span> until independent real-world
            measurements are submitted and reviewed.
          </span>
        </div>
      )}

      {/* Six Honest Pipeline KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-[#1C2A45] border border-[#1C2A45] rounded-xl overflow-hidden">
        {[
          { label: 'Problems Submitted', value: stats.totalProblems },
          { label: 'Problems Analyzed', value: stats.problemsAnalyzed },
          { label: 'Solutions Proposed', value: stats.solutionsProposed },
          { label: 'Approved for Pilot', value: stats.approvedForPilot },
          { label: 'Undergoing Validation', value: stats.undergoingValidation },
          { label: 'Verified Outcomes', value: stats.verifiedOutcomes },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-[#0E172B] px-4 py-4 space-y-1">
            <div className="text-2xl font-mono font-semibold text-white tabular-nums">
              {kpi.value}
            </div>
            <div className="text-xs text-slate-400 leading-snug">{kpi.label}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Records by Lifecycle Stage</h2>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.lifecycleBreakdown} margin={{ top: 8, right: 12, left: -12, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1C2A45" />
                <XAxis
                  dataKey="stage"
                  stroke="#94A3B8"
                  tick={{ fontSize: 10 }}
                  angle={-18}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis allowDecimals={false} stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1122',
                    border: '1px solid #293C5F',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="count" name="Challenges" fill="#22D3EE" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 space-y-4">
          <h2 className="text-base font-semibold text-white">Stored Challenges by Category</h2>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.categoryBreakdown} margin={{ top: 8, right: 12, left: -12, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1C2A45" />
                <XAxis
                  dataKey="category"
                  stroke="#94A3B8"
                  tick={{ fontSize: 10 }}
                  angle={-18}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis allowDecimals={false} stroke="#94A3B8" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1122',
                    border: '1px solid #293C5F',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="count" name="Challenges" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monitoring Framework Table for Active Problem */}
      {activeProblem && (
        <section className="rounded-xl border border-[#1C2A45] bg-[#0E172B] overflow-hidden space-y-0">
          <div className="px-6 py-4 border-b border-[#1C2A45] flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-white">
                Impact Monitoring Framework (Selected Challenge)
              </h2>
              <p className="text-xs text-slate-400">
                Expected targets are kept separate from measured real-world outcomes.
              </p>
            </div>
            <select
              aria-label="Select challenge for impact indicators"
              value={activeProblem.id}
              onChange={(e) => onSelectProblem(e.target.value)}
              className="max-w-[260px] px-3 py-1.5 rounded-lg bg-[#060B18] border border-[#293C5F] text-xs text-white truncate"
            >
              {problems.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.isDemoData ? 'DEMO' : 'LIVE'}] {p.title}
                </option>
              ))}
            </select>
          </div>

          {activeProblem.isDemoData && (
            <div className="px-6 py-3 border-b border-[#1C2A45]">
              <DemoDataNotice compact />
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0A1122] text-slate-400 border-b border-[#1C2A45]">
                <tr>
                  <th className="py-3 px-4 font-medium">Indicator</th>
                  <th className="py-3 px-4 font-medium">Dimension</th>
                  <th className="py-3 px-4 font-medium">Baseline</th>
                  <th className="py-3 px-4 font-medium">Target (Estimate)</th>
                  <th className="py-3 px-4 font-medium">Measured Outcome</th>
                  <th className="py-3 px-4 font-medium">Verification Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C2A45]">
                {activeProblem.impactIndicators.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 px-4 text-center text-slate-400">
                      No monitoring indicators generated yet for this challenge.
                    </td>
                  </tr>
                ) : (
                  activeProblem.impactIndicators.map((ind, idx) => (
                    <tr key={idx} className="hover:bg-[#121E36]/60">
                      <td className="py-3 px-4 text-white font-medium">{ind.indicator}</td>
                      <td className="py-3 px-4 text-cyan-300 whitespace-nowrap">{ind.dimension}</td>
                      <td className="py-3 px-4 text-slate-300">{ind.baselineValue}</td>
                      <td className="py-3 px-4 text-amber-200">{ind.targetEstimate}</td>
                      <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                        {ind.measuredOutcome ?? 'Not yet measured'}
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        {ind.measurementMethod} ({ind.frequency})
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
