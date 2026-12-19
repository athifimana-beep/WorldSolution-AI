import { useState, useRef, type FormEvent } from 'react';
import {
  ArrowRight,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  Play,
  Loader2,
  XCircle,
} from 'lucide-react';
import {
  AGENT_DEFINITIONS,
  PROBLEM_CATEGORIES,
  type AgentId,
  type AgentStatus,
  type AppView,
  type OrchestratorSSEEvent,
  type ProblemCategory,
  type ProblemRecord,
} from '../../types/platform';
import { createProblem, streamOrchestration } from '../../lib/api';
import { AgentStatusLabel } from '../StatusText';

interface DiscoveryViewProps {
  supportedCountries: string[];
  geminiConfigured: boolean;
  onProblemCreatedAndUpdated: (problem: ProblemRecord) => void;
  onNavigate: (view: AppView) => void;
}

interface LiveLogItem {
  timestamp: string;
  message: string;
  tone: 'info' | 'warning' | 'error' | 'success';
}

export function DiscoveryView({
  supportedCountries,
  geminiConfigured,
  onProblemCreatedAndUpdated,
  onNavigate,
}: DiscoveryViewProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [country, setCountry] = useState('');
  const [category, setCategory] = useState<ProblemCategory>('Water Security');
  const [affectedCommunity, setAffectedCommunity] = useState('');
  const [supportingInfo, setSupportingInfo] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [runMode, setRunMode] = useState<'live' | 'demo' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveProblem, setLiveProblem] = useState<ProblemRecord | null>(null);
  const [agentStatuses, setAgentStatuses] = useState<Partial<Record<AgentId, AgentStatus>>>({});
  const [logs, setLogs] = useState<LiveLogItem[]>([]);
  const [runComplete, setRunComplete] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const handleAnalyze = async (mode: 'live' | 'demo', existingProblem?: ProblemRecord) => {
    setErrorMsg(null);
    setRunComplete(false);

    let target = existingProblem;
    if (!target) {
      if (title.trim().length < 6) {
        setErrorMsg('Please enter a clear problem title (at least 6 characters).');
        return;
      }
      if (description.trim().length < 20) {
        setErrorMsg('Please describe the problem in at least 20 characters so the agents have adequate context.');
        return;
      }
      if (country.trim().length < 2) {
        setErrorMsg('Please specify the affected country or region.');
        return;
      }
      if (affectedCommunity.trim().length < 3) {
        setErrorMsg('Please identify the affected community.');
        return;
      }
    }

    setIsSubmitting(true);
    setRunMode(mode);
    setLogs([
      {
        timestamp: new Date().toLocaleTimeString(),
        message:
          mode === 'live'
            ? 'Submitting challenge to backend and initializing Gemini Central Orchestrator…'
            : 'Initializing deterministic DEMONSTRATION MODE walkthrough (not live AI)…',
        tone: mode === 'live' ? 'info' : 'warning',
      },
    ]);
    setAgentStatuses({});

    try {
      if (!target) {
        target = await createProblem({
          title: title.trim(),
          description: description.trim(),
          country: country.trim(),
          category,
          affectedCommunity: affectedCommunity.trim(),
          supportingInfo: supportingInfo.trim() || undefined,
          isAnonymous,
        });
        setLiveProblem(target);
        onProblemCreatedAndUpdated(target);
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      await streamOrchestration(
        target.id,
        mode,
        (event: OrchestratorSSEEvent) => {
          const ts = new Date(event.timestamp).toLocaleTimeString();
          if (event.type === 'orchestrator_start' && event.message) {
            setLogs((prev) => [...prev, { timestamp: ts, message: event.message!, tone: 'info' }]);
          } else if (event.type === 'orchestrator_plan' && event.message) {
            setLogs((prev) => [...prev, { timestamp: ts, message: event.message!, tone: 'info' }]);
          } else if (event.type === 'agent_status' && event.agentId && event.status) {
            setAgentStatuses((prev) => ({ ...prev, [event.agentId!]: event.status }));
            const meta = AGENT_DEFINITIONS.find((d) => d.id === event.agentId);
            if (event.status === 'Failed') {
              setLogs((prev) => [
                ...prev,
                {
                  timestamp: ts,
                  message: `Agent ${meta?.code ?? ''} ${meta?.shortName ?? event.agentId} failed: ${event.agent?.error || 'Unknown error'}`,
                  tone: 'error',
                },
              ]);
            } else if (event.status === 'Completed' || event.status === 'Needs Verification') {
              setLogs((prev) => [
                ...prev,
                {
                  timestamp: ts,
                  message: `Agent ${meta?.code ?? ''} ${meta?.shortName ?? event.agentId} finished (${event.status}).`,
                  tone: event.status === 'Needs Verification' ? 'warning' : 'success',
                },
              ]);
            }
          } else if (event.type === 'orchestrator_synthesis' && event.message) {
            setLogs((prev) => [...prev, { timestamp: ts, message: event.message!, tone: 'info' }]);
          } else if (event.type === 'orchestrator_complete' && event.problem) {
            setLiveProblem(event.problem);
            onProblemCreatedAndUpdated(event.problem);
            setRunComplete(true);
            setLogs((prev) => [
              ...prev,
              {
                timestamp: ts,
                message: event.message || 'Multi-agent analysis complete.',
                tone: mode === 'demo' ? 'warning' : 'success',
              },
            ]);
          } else if (event.type === 'orchestrator_error') {
            setErrorMsg(event.error || 'Orchestration encountered an error.');
            setLogs((prev) => [
              ...prev,
              {
                timestamp: ts,
                message: event.error || 'Orchestration failed.',
                tone: 'error',
              },
            ]);
          }
        },
        controller.signal
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unexpected submission error.';
      setErrorMsg(msg);
      setLogs((prev) => [
        ...prev,
        { timestamp: new Date().toLocaleTimeString(), message: msg, tone: 'error' },
      ]);
    } finally {
      setIsSubmitting(false);
    }
  };

  const onFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleAnalyze('live');
  };

  const applySamplePrompt = (idx: number) => {
    const presets = [
      {
        title: 'Urban Heat Island Risk in Low-Income Informal Settlements',
        description:
          'Corrugated metal rooftops and sparse tree cover trap dangerous indoor heat during summer heatwaves, disproportionately affecting elderly residents, outdoor workers, and young children with unreliable electricity for cooling.',
        country: 'Pakistan',
        category: 'Climate Change' as ProblemCategory,
        affectedCommunity: 'Dense informal neighborhood households and outdoor day laborers',
        supportingInfo: 'Exploring passive reflective coatings, shaded corridors, and cooling-center scheduling.',
      },
      {
        title: 'Primary School Electricity Interruptions Limiting Evening Study',
        description:
          'Rural secondary and primary schools face recurring evening blackouts that restrict computer labs, lighting for exam prep, and safe refrigeration for clinic-linked vaccines stored on campus.',
        country: 'Nigeria',
        category: 'Energy' as ProblemCategory,
        affectedCommunity: 'Rural students, teachers, and local health staff',
        supportingInfo: 'Interested in comparing solar microgrids with battery-backed efficient LED kits.',
      },
    ];
    const p = presets[idx];
    if (!p) return;
    setTitle(p.title);
    setDescription(p.description);
    setCountry(p.country);
    setCategory(p.category);
    setAffectedCommunity(p.affectedCommunity);
    setSupportingInfo(p.supportingInfo);
    setErrorMsg(null);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1C2A45] pb-5">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-semibold text-white">
            Global Problem Discovery Center
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Submit a real-world challenge to trigger the Central Autonomous Orchestrator and ten
            specialized agents. Avoid submitting sensitive personal or private medical information.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => applySamplePrompt(0)}
            className="px-3 py-1.5 rounded-lg border border-[#293C5F] text-slate-200 hover:bg-[#121E36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Load Sample: Heat Island
          </button>
          <button
            type="button"
            onClick={() => applySamplePrompt(1)}
            className="px-3 py-1.5 rounded-lg border border-[#293C5F] text-slate-200 hover:bg-[#121E36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Load Sample: Rural Schools
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Submission Form */}
        <form
          onSubmit={onFormSubmit}
          className="lg:col-span-7 rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 space-y-5"
        >
          <div className="space-y-1.5">
            <label htmlFor="prob-title" className="block text-xs font-medium text-slate-200">
              Problem Title
            </label>
            <input
              id="prob-title"
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Seasonal drinking water scarcity in rural coastal districts"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-[#293C5F] text-sm text-white placeholder:text-slate-500 focus:border-cyan-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prob-desc" className="block text-xs font-medium text-slate-200">
              Problem Description
            </label>
            <textarea
              id="prob-desc"
              required
              rows={4}
              maxLength={2500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the observed problem, who is impacted, when it worsens, and what local constraints matter most."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-[#293C5F] text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 resize-y"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="prob-country" className="block text-xs font-medium text-slate-200">
                Country or Region
              </label>
              <input
                id="prob-country"
                type="text"
                required
                list="ws-countries-list"
                maxLength={100}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="e.g., Kenya, India, Peru"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-[#293C5F] text-sm text-white placeholder:text-slate-500 focus:border-cyan-400"
              />
              <datalist id="ws-countries-list">
                {supportedCountries.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prob-category" className="block text-xs font-medium text-slate-200">
                Problem Category
              </label>
              <select
                id="prob-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProblemCategory)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-[#293C5F] text-sm text-white focus:border-cyan-400"
              >
                {PROBLEM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prob-community" className="block text-xs font-medium text-slate-200">
              Affected Community
            </label>
            <input
              id="prob-community"
              type="text"
              required
              maxLength={240}
              value={affectedCommunity}
              onChange={(e) => setAffectedCommunity(e.target.value)}
              placeholder="e.g., Smallholder farming households, rural primary schools"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-[#293C5F] text-sm text-white placeholder:text-slate-500 focus:border-cyan-400"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prob-support" className="block text-xs font-medium text-slate-200">
              Optional Supporting Context (no private data)
            </label>
            <textarea
              id="prob-support"
              rows={2}
              maxLength={1500}
              value={supportingInfo}
              onChange={(e) => setSupportingInfo(e.target.value)}
              placeholder="Optional public reports, local constraints, or budget ceiling."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#060B18] border border-[#293C5F] text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 resize-y"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="mt-0.5 accent-cyan-400"
            />
            <span>
              Submit anonymously. Do not include names, phone numbers, exact home addresses, or
              sensitive personal information.
            </span>
          </label>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg border border-rose-500/40 bg-rose-950/35 text-xs text-rose-200"
            >
              <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-2 flex-1">
                <p>{errorMsg}</p>
                {liveProblem && (
                  <button
                    type="button"
                    onClick={() => void handleAnalyze('demo', liveProblem)}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30 font-medium cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    Run Clearly Labelled Demonstration Mode Instead
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#1C2A45]">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 text-[#060B18] text-sm font-semibold hover:bg-cyan-300 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSubmitting && runMode === 'live' ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              )}
              ANALYZE THIS PROBLEM
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => void handleAnalyze('demo')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-amber-500/40 bg-amber-950/30 text-amber-200 text-xs font-medium hover:bg-amber-950/55 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSubmitting && runMode === 'demo' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Preview in Demo Mode
            </button>
          </div>

          {!geminiConfigured && (
            <p className="flex items-center gap-2 text-xs text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Server does not currently detect a Gemini API key. Clicking ANALYZE THIS PROBLEM will report that honestly; use Preview in Demo Mode to test the workflow immediately.
            </p>
          )}
        </form>

        {/* Live Orchestration Execution Panel */}
        <div className="lg:col-span-5 rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white">Orchestration Stage Monitor</h2>
            <p className="text-xs text-slate-400">
              Displays genuine live execution states streamed from the backend server.
            </p>
          </div>

          {runMode === 'demo' && (
            <div className="px-3 py-2 rounded-lg border border-amber-500/35 bg-amber-950/35 text-xs font-mono text-amber-200">
              DEMONSTRATION DATA — NOT LIVE AI GENERATED.
            </div>
          )}

          <div className="divide-y divide-[#1C2A45] border-t border-b border-[#1C2A45]">
            {AGENT_DEFINITIONS.map((def) => {
              const st = agentStatuses[def.id] ?? 'Idle';
              return (
                <div key={def.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <span className="font-mono text-slate-500 tabular-nums shrink-0">{def.code}</span>
                    <span className="text-slate-200 truncate">{def.name}</span>
                  </div>
                  <AgentStatusLabel status={st} />
                </div>
              );
            })}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-medium text-slate-300">Event Trace</h3>
            {logs.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Submit a problem to observe real task delegation, search-grounding, validation, and synthesis events.
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                {logs.map((entry, idx) => (
                  <div
                    key={`${entry.timestamp}-${idx}`}
                    className={`text-xs leading-relaxed ${
                      entry.tone === 'error'
                        ? 'text-rose-300'
                        : entry.tone === 'warning'
                          ? 'text-amber-300'
                          : entry.tone === 'success'
                            ? 'text-emerald-300'
                            : 'text-slate-300'
                    }`}
                  >
                    <span className="font-mono text-[11px] text-slate-500 mr-2 tabular-nums">
                      {entry.timestamp}
                    </span>
                    {entry.message}
                  </div>
                ))}
              </div>
            )}
          </div>

          {runComplete && liveProblem && (
            <div className="pt-3 border-t border-[#1C2A45] space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-emerald-300 font-medium">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                Analysis stored and ready for human review.
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('command')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-400 text-[#060B18] text-xs font-semibold hover:bg-cyan-300 cursor-pointer"
                >
                  Open AI Command Center
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('innovation')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#293C5F] text-slate-100 text-xs font-medium hover:bg-[#121E36] cursor-pointer"
                >
                  Innovation Lab
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
