import { useMemo, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import * as topojson from 'topojson-client';
import worldData from 'world-atlas/countries-110m.json';
import { ArrowRight, MapPin } from 'lucide-react';
import { PROBLEM_CATEGORIES, type AppView, type ProblemRecord } from '../../types/platform';
import { DemoDataNotice } from '../StatusText';

interface GlobalMapViewProps {
  problems: ProblemRecord[];
  onSelectProblem: (id: string) => void;
  onNavigate: (view: AppView) => void;
}

export function GlobalMapView({
  problems,
  onSelectProblem,
  onNavigate,
}: GlobalMapViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [originFilter, setOriginFilter] = useState<'all' | 'live' | 'demo'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(problems[0]?.id ?? null);

  const filtered = useMemo(() => {
    return problems.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (originFilter === 'live' && p.isDemoData) return false;
      if (originFilter === 'demo' && !p.isDemoData) return false;
      return true;
    });
  }, [problems, categoryFilter, originFilter]);

  const activeCodes = useMemo(() => {
    const s = new Set<string>();
    for (const p of filtered) {
      if (p.countryCode && p.countryCode !== '000') {
        s.add(p.countryCode.padStart(3, '0'));
      }
    }
    return s;
  }, [filtered]);

  const { countryPaths, projection } = useMemo(() => {
    const width = 920;
    const height = 470;
    const proj = geoNaturalEarth1().scale(172).translate([width / 2, height / 2 + 12]);
    const pathGen = geoPath(proj);
    const topology = worldData as unknown as Parameters<typeof topojson.feature>[0];
    const objects = (worldData as unknown as { objects: { countries: Parameters<typeof topojson.feature>[1] } }).objects.countries;
    const geo = topojson.feature(topology, objects) as unknown as {
      features: Array<{ id?: string | number; geometry: Parameters<typeof pathGen>[0] }>;
    };
    const paths = geo.features.map((f, idx) => ({
      key: String(f.id ?? idx),
      id: String(f.id ?? '').padStart(3, '0'),
      d: pathGen(f as unknown as Parameters<typeof pathGen>[0]) || '',
    }));
    return { countryPaths: paths, projection: proj };
  }, []);

  const selected = filtered.find((p) => p.id === selectedId) ?? filtered[0] ?? null;

  const availableCategories = useMemo(() => {
    const cats = new Set<string>(problems.map((p) => p.category));
    return ['All', ...PROBLEM_CATEGORIES.filter((c) => cats.has(c))];
  }, [problems]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1C2A45] pb-5">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-semibold text-white">Global Problem Map</h1>
          <p className="text-sm text-slate-300">
            Country-level visualization of stored submissions only. No geographic reports are
            fabricated; demonstration locations are clearly marked.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0E172B] border border-[#1C2A45]">
          {(['all', 'live', 'demo'] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setOriginFilter(opt)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                originFilter === opt
                  ? 'bg-cyan-400 text-[#060B18]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {opt === 'all' ? 'All Records' : opt === 'live' ? 'User-Submitted' : 'Demonstration'}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {availableCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              categoryFilter === cat
                ? 'bg-[#121E36] border-cyan-400/60 text-cyan-200'
                : 'bg-[#0E172B] border-[#1C2A45] text-slate-300 hover:border-[#293C5F] hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Vector World Map */}
        <div className="lg:col-span-8 rounded-xl border border-[#1C2A45] bg-[#0A1122] p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 920 470"
              className="w-full h-auto block min-w-[540px]"
              role="img"
              aria-label="Interactive Natural Earth world map highlighting countries with stored global problem records"
            >
              <rect x="0" y="0" width="920" height="470" fill="#070E1E" rx="8" />
              <g>
                {countryPaths.map((cp) => {
                  const active = activeCodes.has(cp.id);
                  return (
                    <path
                      key={cp.key}
                      d={cp.d}
                      fill={active ? '#163A59' : '#111D33'}
                      stroke={active ? '#22D3EE' : '#1C2A45'}
                      strokeWidth={active ? 1.1 : 0.6}
                    />
                  );
                })}
              </g>
              <g>
                {filtered.map((prob) => {
                  const coords = projection(prob.coordinates);
                  if (!coords) return null;
                  const [x, y] = coords;
                  const isSelected = selected?.id === prob.id;
                  const color = prob.isDemoData ? '#FBBF24' : '#22D3EE';
                  return (
                    <g
                      key={prob.id}
                      transform={`translate(${x}, ${y})`}
                      onClick={() => setSelectedId(prob.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        r={isSelected ? 15 : 10}
                        fill={color}
                        fillOpacity={isSelected ? 0.25 : 0.14}
                      />
                      <circle
                        r={isSelected ? 6.5 : 5}
                        fill={color}
                        stroke="#060B18"
                        strokeWidth="1.5"
                      />
                      <title>{`${prob.country}: ${prob.title}`}</title>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 border-t border-[#1C2A45] pt-3">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block" aria-hidden="true" />
                User-Submitted Record
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" aria-hidden="true" />
                Demonstration Sample
              </span>
            </div>
            <span className="tabular-nums">
              Showing {filtered.length} stored location{filtered.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {/* Regional Summary Panel */}
        <div className="lg:col-span-4 rounded-xl border border-[#1C2A45] bg-[#0E172B] p-6 flex flex-col justify-between space-y-5">
          {selected ? (
            <>
              <div className="space-y-4">
                {selected.isDemoData && <DemoDataNotice compact />}
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-cyan-300">
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {selected.country} · {selected.region}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-white leading-snug">
                    {selected.title}
                  </h2>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{selected.description}</p>
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#1C2A45] text-xs">
                  <div>
                    <div className="text-slate-400">Category</div>
                    <div className="text-slate-100 font-medium mt-0.5">{selected.category}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Review Stage</div>
                    <div className="text-slate-100 font-medium mt-0.5">
                      {selected.lifecycleStatus}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Solution Concepts</div>
                    <div className="text-slate-100 font-mono tabular-nums mt-0.5">
                      {selected.solutions.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400">Moderation</div>
                    <div className="text-slate-100 font-medium mt-0.5">
                      {selected.moderationStatus}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#1C2A45] flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectProblem(selected.id);
                    onNavigate('command');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-400 text-[#060B18] text-xs font-semibold hover:bg-cyan-300 cursor-pointer"
                >
                  Open Analysis
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectProblem(selected.id);
                    onNavigate('simulation');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#293C5F] text-xs font-medium text-slate-100 hover:bg-[#121E36] cursor-pointer"
                >
                  Run Simulation
                </button>
              </div>
            </>
          ) : (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm text-slate-300 font-medium">No matching locations</p>
              <p className="text-xs text-slate-400">
                Try switching the origin or category filter, or submit a new problem in Discovery.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Stored Regional List */}
      <section className="rounded-xl border border-[#1C2A45] bg-[#0E172B] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1C2A45] text-sm font-semibold text-white">
          Stored Regional Records
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0A1122] text-slate-400 border-b border-[#1C2A45]">
              <tr>
                <th className="py-3 px-4 font-medium">Country / Region</th>
                <th className="py-3 px-4 font-medium">Challenge</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Stage</th>
                <th className="py-3 px-4 font-medium">Data Origin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C2A45]">
              {filtered.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`cursor-pointer transition-colors ${
                    selected?.id === p.id ? 'bg-[#121E36]' : 'hover:bg-[#121E36]/60'
                  }`}
                >
                  <td className="py-3 px-4 text-slate-200 whitespace-nowrap">{p.country}</td>
                  <td className="py-3 px-4 text-white font-medium max-w-md truncate">{p.title}</td>
                  <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{p.category}</td>
                  <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{p.lifecycleStatus}</td>
                  <td className="py-3 px-4 font-mono whitespace-nowrap">
                    <span className={p.isDemoData ? 'text-amber-300' : 'text-cyan-300'}>
                      {p.isDemoData ? 'DEMONSTRATION' : 'USER-SUBMITTED'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
