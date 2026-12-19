import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Compass,
  Cpu,
  Globe2,
  FlaskConical,
  SlidersHorizontal,
  BarChart3,
  Users,
  Presentation,
  Menu,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { AppView, PlatformStats, ProblemRecord } from './types/platform';
import { fetchHealth, fetchProblems, fetchStats } from './lib/api';
import { BrandMark } from './components/BrandMark';
import { DashboardView } from './components/views/DashboardView';
import { DiscoveryView } from './components/views/DiscoveryView';
import { CommandCenterView } from './components/views/CommandCenterView';
import { GlobalMapView } from './components/views/GlobalMapView';
import { InnovationLabView } from './components/views/InnovationLabView';
import { SimulationCenterView } from './components/views/SimulationCenterView';
import { ImpactView } from './components/views/ImpactView';
import { CommunityPortalView } from './components/views/CommunityPortalView';
import { PresentationModeView } from './components/views/PresentationModeView';

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'discovery', label: 'Problem Discovery', icon: Compass },
  { id: 'command', label: 'AI Command Center', icon: Cpu },
  { id: 'map', label: 'Global Problem Map', icon: Globe2 },
  { id: 'innovation', label: 'Innovation Lab', icon: FlaskConical },
  { id: 'simulation', label: 'Simulation Center', icon: SlidersHorizontal },
  { id: 'impact', label: 'Impact Intelligence', icon: BarChart3 },
  { id: 'community', label: 'Community Portal', icon: Users },
  { id: 'presentation', label: 'Judge Mode', icon: Presentation },
];

export default function App() {
  const [view, setView] = useState<AppView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [problems, setProblems] = useState<ProblemRecord[]>([]);
  const [activeProblemId, setActiveProblemId] = useState<string | null>(null);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(true);
  const [supportedCountries, setSupportedCountries] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    try {
      const [healthRes, problemsRes, statsRes] = await Promise.all([
        fetchHealth(),
        fetchProblems(),
        fetchStats(),
      ]);
      setGeminiConfigured(healthRes.geminiConfigured);
      setSupportedCountries(healthRes.supportedCountries ?? []);
      setProblems(problemsRes);
      setStats(statsRes);
      setActiveProblemId((prev) =>
        prev && problemsRes.some((p) => p.id === prev) ? prev : (problemsRes[0]?.id ?? null)
      );
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to World Solution AI backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const activeProblem = problems.find((p) => p.id === activeProblemId) ?? problems[0] ?? null;

  const handleProblemUpdated = (updated: ProblemRecord) => {
    setProblems((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      const next = exists
        ? prev.map((p) => (p.id === updated.id ? updated : p))
        : [updated, ...prev];
      return next;
    });
    setActiveProblemId(updated.id);
    void fetchStats().then(setStats).catch(() => {});
  };

  const handleProblemDeleted = (id: string) => {
    setProblems((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (activeProblemId === id) {
        setActiveProblemId(next[0]?.id ?? null);
      }
      return next;
    });
    void fetchStats().then(setStats).catch(() => {});
  };

  const navigate = (next: AppView) => {
    setView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#060B18] text-[#F1F5F9] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-[#1C2A45] bg-[#0A1122] sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-[#1C2A45] flex items-center gap-3">
          <BrandMark size={28} />
          <div className="min-w-0">
            <div className="font-display font-bold text-sm tracking-tight text-white whitespace-nowrap truncate">
              WorldSolution AI
            </div>
            <div className="text-[11px] text-slate-400 truncate">
              Intelligence for a Better World
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-cyan-400/12 text-cyan-200 border border-cyan-400/35'
                    : 'text-slate-300 border border-transparent hover:bg-[#121E36] hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-cyan-300' : 'text-slate-400'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1C2A45] text-[11px] text-slate-400 space-y-1">
          <div className="font-medium text-slate-200">Responsible AI Gate</div>
          <p className="leading-relaxed">
            Advisory intelligence only. High-impact decisions always require human verification.
          </p>
        </div>
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/65"
          />
          <aside className="relative z-10 w-72 max-w-[82vw] bg-[#0A1122] border-r border-[#1C2A45] flex flex-col h-full">
            <div className="px-5 py-4 border-b border-[#1C2A45] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandMark size={26} />
                <span className="font-display font-bold text-sm text-white truncate">
                  WorldSolution AI
                </span>
              </div>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-300 hover:bg-[#121E36]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-cyan-400/12 text-cyan-200 border border-cyan-400/35'
                        : 'text-slate-300 border border-transparent hover:bg-[#121E36]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Responsive Top Bar */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 lg:px-8 border-b border-[#1C2A45] bg-[#060B18]/92 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-slate-200 hover:bg-[#121E36] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden flex items-center gap-2 min-w-0">
              <BrandMark size={22} />
              <span className="font-display font-bold text-sm text-white whitespace-nowrap truncate">
                WorldSolution AI
              </span>
            </div>
            <div className="hidden lg:block text-xs text-slate-400 whitespace-nowrap truncate">
              {NAV_ITEMS.find((i) => i.id === view)?.label}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('discovery')}
              className="px-3.5 py-1.5 rounded-lg bg-cyan-400 text-[#060B18] text-xs font-semibold hover:bg-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              New Analysis
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {loading ? (
            <div className="space-y-4">
              <div className="h-56 rounded-xl bg-[#0E172B] border border-[#1C2A45] animate-pulse" />
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="h-24 rounded-xl bg-[#0E172B] border border-[#1C2A45] animate-pulse" />
                <div className="h-24 rounded-xl bg-[#0E172B] border border-[#1C2A45] animate-pulse" />
                <div className="h-24 rounded-xl bg-[#0E172B] border border-[#1C2A45] animate-pulse" />
              </div>
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="p-6 rounded-xl border border-rose-500/40 bg-rose-950/30 space-y-3"
            >
              <div className="flex items-center gap-2 text-rose-200 font-semibold text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                Unable to load World Solution AI records
              </div>
              <p className="text-xs text-rose-100/85">{loadError}</p>
              <button
                type="button"
                onClick={() => void refreshData()}
                className="px-4 py-2 rounded-lg bg-rose-500/20 border border-rose-400/40 text-xs text-rose-100 hover:bg-rose-500/30 cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          ) : (
            <>
              {view === 'dashboard' && (
                <DashboardView
                  stats={stats}
                  problems={problems}
                  activeProblem={activeProblem}
                  geminiConfigured={geminiConfigured}
                  onSelectProblem={setActiveProblemId}
                  onNavigate={navigate}
                />
              )}
              {view === 'discovery' && (
                <DiscoveryView
                  supportedCountries={supportedCountries}
                  geminiConfigured={geminiConfigured}
                  onProblemCreatedAndUpdated={handleProblemUpdated}
                  onNavigate={navigate}
                />
              )}
              {view === 'command' && (
                <CommandCenterView
                  problems={problems}
                  activeProblem={activeProblem}
                  onSelectProblem={setActiveProblemId}
                  onProblemUpdated={handleProblemUpdated}
                  onProblemDeleted={handleProblemDeleted}
                />
              )}
              {view === 'map' && (
                <GlobalMapView
                  problems={problems}
                  onSelectProblem={setActiveProblemId}
                  onNavigate={navigate}
                />
              )}
              {view === 'innovation' && (
                <InnovationLabView
                  problems={problems}
                  activeProblem={activeProblem}
                  onSelectProblem={setActiveProblemId}
                  onProblemUpdated={handleProblemUpdated}
                  onNavigate={navigate}
                />
              )}
              {view === 'simulation' && (
                <SimulationCenterView
                  problems={problems}
                  activeProblem={activeProblem}
                  onSelectProblem={setActiveProblemId}
                />
              )}
              {view === 'impact' && (
                <ImpactView
                  stats={stats}
                  problems={problems}
                  activeProblem={activeProblem}
                  onSelectProblem={setActiveProblemId}
                />
              )}
              {view === 'community' && (
                <CommunityPortalView
                  problems={problems}
                  activeProblem={activeProblem}
                  onSelectProblem={setActiveProblemId}
                  onProblemUpdated={handleProblemUpdated}
                  onNavigate={navigate}
                />
              )}
              {view === 'presentation' && (
                <PresentationModeView
                  problems={problems}
                  activeProblem={activeProblem}
                  onSelectProblem={setActiveProblemId}
                />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-[#1C2A45] px-4 sm:px-6 lg:px-8 py-5 text-xs text-slate-400">
          <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-2">
            <span>World Solution AI — One World. Millions of Problems. Smarter Solutions.</span>
            <span>Simulated figures are estimates, not measured real-world outcomes.</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
