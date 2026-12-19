import type { AgentStatus } from '../types/platform';
import { Check, AlertTriangle, XCircle, Loader2, Circle } from 'lucide-react';

export function AgentStatusLabel({ status }: { status: AgentStatus }) {
  if (status === 'Working') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 whitespace-nowrap shrink-0">
        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
        Working
      </span>
    );
  }
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 whitespace-nowrap shrink-0">
        <Check className="w-3.5 h-3.5" aria-hidden="true" />
        Completed
      </span>
    );
  }
  if (status === 'Needs Verification') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
        Needs Verification
      </span>
    );
  }
  if (status === 'Failed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-300 whitespace-nowrap shrink-0">
        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 whitespace-nowrap shrink-0">
      <Circle className="w-3 h-3" aria-hidden="true" />
      Idle
    </span>
  );
}

export function DemoDataNotice({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-300 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        DEMONSTRATION DATA
      </span>
    );
  }
  return (
    <div
      role="note"
      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-amber-950/35 border border-amber-500/30 rounded-lg text-xs text-amber-200"
    >
      <div className="flex items-center gap-2 font-medium">
        <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
        <span className="font-mono tracking-wide">DEMONSTRATION DATA — NOT LIVE AI GENERATED.</span>
      </div>
      <span className="text-amber-200/80">
        Illustrative sample workflow for judging and testing. Never presented as measured real-world results.
      </span>
    </div>
  );
}
