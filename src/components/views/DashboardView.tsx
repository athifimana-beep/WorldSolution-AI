import {
  ArrowRight,
  Compass,
  Cpu,
  FlaskConical,
  Globe2,
  SlidersHorizontal,
  BarChart3,
  Presentation,
  AlertTriangle,
} from 'lucide-react';
import {
  AGENT_DEFINITIONS,
  type AppView,
  type PlatformStats,
  type ProblemRecord,
} from '../../types/platform';
import { OrbitalLattice } from '../BrandMark';
import { AgentStatusLabel, DemoDataNotice } from '../StatusText';

const HERO_IMAGE = '/src/assets/images/hero_global_intelligence_1797672102076.jpg';

const CHALLENGE_IMAGES: Record<'water' | 'food' | 'disaster', string> = {
  water: '/src/assets/images/challenge_water_security_1797672101609.jpg',
  food: '/src/assets/images/challenge_food_waste_1797672101567.jpg',
  disaster: '/src/assets/images/challenge_disaster_resilience_1797672102880.jpg',
};

interface DashboardViewProps {
  stats: PlatformStats | null;
  problems: ProblemRecord[];
  activeProblem: ProblemRecord | null;
  geminiConfigured: boolean;
  onSelectProblem: (id: string) => void;
  onNavigate: (view: AppView) => void;
}

export function DashboardView({
  stats,
  problems,
  activeProblem,
  geminiConfigured,
  onSelectProblem,
  onNavigate,
}: DashboardViewProps) {
  const featured = problems.filter((p) => p.isDemoData).slice(0, 3);
  const recent = problems.slice(0, 5);

  const quickModules: Array<{
    view: AppView;
    title: string;
    desc: string;
    icon: typeof Compass;
  }> = [
    {
      view: 'discovery',
      title: 'Problem Discovery',
      desc: 'Submit a challenge and launch live multi-agent orchestration.',
      icon: Compass,
    },
    {
      view: 'command',
      title: 'AI Command Center',
      desc: 'Inspect all ten agents, delegation logs, and causal graphs.',
      icon: Cpu,
    },
    {
      view: 'map',
      title: 'Global Problem Map',
      desc: 'Filter country-level challenges and verified regional summaries.',
      icon: Globe2,
    },
    {
      view: 'innovation',
      title: 'Innovation Laboratory',
      desc: 'Compare cost-tiered concepts, evidence gaps, and trade-offs.',
      icon: FlaskConical,
    },
    {
      view: 'simulation',
      title: 'Simulation Center',
      desc: 'Model baseline vs. proposed scenarios with explicit estimate labels.',
      icon: SlidersHorizontal,
    },
    {
      view: 'impact',
      title: 'Impact Intelligence',
      desc: 'Track pilot milestones, verified outcomes, and export PDF dossiers.',
      icon: BarChart3,
    },
  ];

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-xl border border-[#1C2A45] bg-[#080F20]">
        <img
          src={HERO_IMAGE}
          alt="Curved Earth horizon viewed from orbit at night"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#060B18] via-[#060B18]/88 to-[#060B18]/30"
        />
        <div className="relative grid lg:grid-cols-12 gap-6 items-center px-6 py-10 sm:px-10 sm:py-12">
          <div className="lg:col-span-8 space-y-5">
            <p className="text-xs font-mono tracking-wide text-cyan-300">
              One World. Millions of Problems. Smarter Solutions.
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold leading-[1.12] tracking-tight text-white max-w-2xl">
              Autonomous Multi-Agent Global Problem-Solving Intelligence
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              World Solution AI coordinates ten specialized research, systems-analysis, innovation,
              simulation, and ethics agents to transform real-world challenges into validated,
              human-reviewed solution roadmaps.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('discovery')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cyan-400 text-[#060B18] text-sm font-semibold hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Global Problem Discovery
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('presentation')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#293C5F] bg-[#0E172B]/80 text-slate-100 text-sm font-medium hover:bg-[#121E36] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Presentation className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                Judge Presentation Mode
              </button>
            </div>
            {!geminiConfigured && (
              <p className="inline-flex items-center gap-2 text-xs text-amber-300/95 pt-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Live Gemini API key not detected on server. Demonstration Mode remains fully interactive.
              </p>
            )}
          </div>
          <div className="hidden lg:flex lg:col-span-4 items-center justify-end pr-2">
            <div className="w-60 h-60">
              <OrbitalLattice />
            </div>
          </div>
        </div>
      </section>

      {/* Honest Stored Platform Statistics */}
      <section aria-labelledby="stats-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="stats-heading" className="text-lg font-semibold text-white">
            Stored Platform Records
          </h2>
          <p className="text-xs text-slate-400">
            Computed directly from stored records ({stats?.liveProblems ?? 0} user-submitted ·{' '}
            {stats?.demoProblems ?? 0} demonstration samples)
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-[#1C2A45] border border-[#1C2A45] rounded-xl overflow-hidden">
          {[
            { label: 'Problems Submitted', value: stats?.totalProblems ?? problems.length },
            { label: 'Analyses Completed', value: stats?.problemsAnalyzed ?? 0 },
            { label: 'Solutions Proposed', value: stats?.solutionsProposed ?? 0 },
            { label: 'Approved for Pilot', value: stats?.approvedForPilot ?? 0 },
            { label: 'Under Validation', value: stats?.undergoingValidation ?? 0 },
            { label: 'Verified Outcomes', value: stats?.verifiedOutcomes ?? 0 },
          ].map((item) => (
            <div key={item.label} className="bg-[#0E172B] px-4 py-4 space-y-1">
              <div className="text-2xl font-mono font-semibold text-white tabular-nums">
                {item.value}
              </div>
              <div className="text-xs text-slate-400 leading-snug">{item.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Global Challenges (Demonstration Dossiers) */}
      <section aria-labelledby="featured-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 id="featured-heading" className="text-lg font-semibold text-white">
              Featured Global Challenges
            </h2>
            <p className="text-xs text-slate-400">
              Complete ten-agent walkthrough dossiers prepared for evaluation and competition judging.
            </p>
          </div>
          <span className="text-xs font-mono text-amber-300">
            DEMONSTRATION DATA — NOT LIVE AI GENERATED
          </span>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {featured.map((prob) => {
            const imgSrc = prob.featuredImageKey ? CHALLENGE_IMAGES[prob.featuredImageKey] : undefined;
            return (
              <article
                key={prob.id}
                className="group flex flex-col rounded-xl border border-[#1C2A45] bg-[#0E172B] overflow-hidden hover:border-cyan-500/45 transition-colors"
              >
                <div className="relative aspect-[4/3] w-full bg-[#0A1122] overflow-hidden">
                  {imgSrc && (
                    <img
                      src={imgSrc}
                      alt={prob.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0E172B] via-[#0E172B]/25 to-transparent"
                  />
                </div>
                <div className="flex-1 flex flex-col p-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                    <span className="text-cyan-300">{prob.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{prob.country}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300 font-mono">Demo</span>
                  </div>
                  <h3 className="text-base font-semibold text-white leading-snug">
                    {prob.title}
                  </h3>
                  <p className="text-sm text-slate-300/90 leading-relaxed line-clamp-3 flex-1">
                    {prob.description}
                  </p>
                  <div className="pt-2 border-t border-[#1C2A45] flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400 tabular-nums">
                      {prob.solutions.length} concepts · {prob.lifecycleStatus}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProblem(prob.id);
                        onNavigate('command');
                      }}
                      className="inline-flex items-center gap-1 font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Inspect
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Ten-Agent Status Snapshot & Recent Analyses */}
      <section className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 space-y-4 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <h2 className="text-lg font-semibold text-white">Active Agent Architecture</h2>
              <p className="text-xs text-slate-400 truncate max-w-md">
                {activeProblem ? activeProblem.title : 'Select a challenge to view agent statuses'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('command')}
              className="text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Command Center
            </button>
          </div>

          {activeProblem?.isDemoData && <DemoDataNotice />}

          <div className="divide-y divide-[#1C2A45] border-t border-[#1C2A45] flex-1">
            {AGENT_DEFINITIONS.map((def) => {
              const rec = activeProblem?.agents[def.id];
              return (
                <div
                  key={def.id}
                  className="flex items-center justify-between gap-4 py-2.5 text-sm"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                      {def.code}
                    </span>
                    <span className="text-slate-100 font-medium truncate">{def.name}</span>
                  </div>
                  <AgentStatusLabel status={rec?.status ?? 'Idle'} />
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 space-y-4 flex flex-col">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">Recent Problem Analyses</h2>
            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              className="text-xs font-medium text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Analysis
            </button>
          </div>

          <div className="divide-y divide-[#1C2A45] border-t border-[#1C2A45] flex-1">
            {recent.map((prob) => {
              const isSelected = activeProblem?.id === prob.id;
              return (
                <button
                  key={prob.id}
                  type="button"
                  onClick={() => {
                    onSelectProblem(prob.id);
                    onNavigate('command');
                  }}
                  className={`w-full text-left py-3.5 px-2 -mx-2 rounded-lg transition-colors cursor-pointer space-y-1 ${
                    isSelected ? 'bg-[#121E36]' : 'hover:bg-[#121E36]/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="truncate">
                      {prob.category} · {prob.country}
                    </span>
                    <span className="font-mono text-[11px] shrink-0 text-slate-300">
                      {prob.isDemoData ? 'DEMO' : 'LIVE'}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-white leading-snug line-clamp-2">
                    {prob.title}
                  </div>
                  <div className="text-xs text-slate-400 tabular-nums">
                    Stage: {prob.lifecycleStatus} · {prob.solutions.length} solution concepts
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Platform Workspaces Grid */}
      <section aria-labelledby="workspaces-heading" className="space-y-4">
        <h2 id="workspaces-heading" className="text-lg font-semibold text-white">
          Intelligence Workspaces
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.view}
                type="button"
                onClick={() => onNavigate(mod.view)}
                className="text-left p-5 rounded-xl border border-[#1C2A45] bg-[#0E172B] hover:border-cyan-500/45 hover:bg-[#121E36] transition-colors cursor-pointer space-y-2"
              >
                <Icon className="w-5 h-5 text-cyan-300" aria-hidden="true" />
                <div className="text-sm font-semibold text-white">{mod.title}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{mod.desc}</p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
