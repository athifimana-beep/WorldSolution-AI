import type {
  AgentId,
  ModerationReport,
  OrchestratorSSEEvent,
  PlatformStats,
  ProblemCategory,
  ProblemRecord,
  ProjectLifecycleStatus,
} from '../types/platform';

export interface HealthInfo {
  ok: boolean;
  geminiConfigured: boolean;
  storage: string;
  supportedCountries: string[];
}

export interface CreateProblemPayload {
  title: string;
  description: string;
  country: string;
  category: ProblemCategory;
  affectedCommunity: string;
  supportingInfo?: string;
  isAnonymous: boolean;
}

export async function fetchHealth(): Promise<HealthInfo> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error('Unable to reach server health endpoint.');
  return res.json();
}

export async function fetchStats(): Promise<PlatformStats> {
  const res = await fetch('/api/stats');
  if (!res.ok) throw new Error('Unable to load platform statistics.');
  return res.json();
}

export async function fetchProblems(): Promise<ProblemRecord[]> {
  const res = await fetch('/api/problems');
  if (!res.ok) throw new Error('Unable to load problem records.');
  const data = await res.json();
  return data.problems ?? [];
}

export async function fetchProblemById(id: string): Promise<ProblemRecord> {
  const res = await fetch(`/api/problems/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error('Problem record not found.');
  const data = await res.json();
  return data.problem;
}

export async function createProblem(payload: CreateProblemPayload): Promise<ProblemRecord> {
  const res = await fetch('/api/problems', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Could not submit problem.');
  }
  return data.problem;
}

export async function streamOrchestration(
  problemId: string,
  mode: 'live' | 'demo',
  onEvent: (event: OrchestratorSSEEvent) => void,
  signal?: AbortSignal
): Promise<void> {
  const endpoint =
    mode === 'live'
      ? `/api/problems/${encodeURIComponent(problemId)}/analyze`
      : `/api/problems/${encodeURIComponent(problemId)}/demo-analyze`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { Accept: 'text/event-stream' },
    signal,
  });

  if (!res.ok || !res.body) {
    let errMsg = `Orchestration request failed (${res.status}).`;
    try {
      const json = await res.json();
      if (json?.error) errMsg = json.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(errMsg);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split('\n\n');
    buffer = chunks.pop() ?? '';

    for (const chunk of chunks) {
      const line = chunk
        .split('\n')
        .find((l) => l.startsWith('data:'));
      if (!line) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr) continue;
      try {
        const parsed = JSON.parse(jsonStr) as OrchestratorSSEEvent;
        onEvent(parsed);
      } catch {
        // skip malformed chunk
      }
    }
  }
}

export async function retryAgent(problemId: string, agentId: AgentId): Promise<ProblemRecord> {
  const res = await fetch(
    `/api/problems/${encodeURIComponent(problemId)}/agents/${encodeURIComponent(agentId)}/retry`,
    { method: 'POST' }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Could not retry agent.');
  return data.problem;
}

export async function selectSolution(problemId: string, solutionId: string): Promise<ProblemRecord> {
  const res = await fetch(`/api/problems/${encodeURIComponent(problemId)}/solution`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ solutionId }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Could not select solution.');
  return data.problem;
}

export async function changeLifecycleStatus(
  problemId: string,
  status: ProjectLifecycleStatus
): Promise<ProblemRecord> {
  const res = await fetch(`/api/problems/${encodeURIComponent(problemId)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Could not update status.');
  return data.problem;
}

export async function removeProblem(problemId: string): Promise<void> {
  const res = await fetch(`/api/problems/${encodeURIComponent(problemId)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || 'Could not remove problem.');
  }
}

export async function fetchCommunity(): Promise<{
  problems: ProblemRecord[];
  moderationReports: ModerationReport[];
}> {
  const res = await fetch('/api/community');
  if (!res.ok) throw new Error('Could not load community portal.');
  return res.json();
}

export async function submitFeedback(
  problemId: string,
  payload: { authorLabel?: string; role?: string; isAnonymous: boolean; message: string }
): Promise<ProblemRecord> {
  const res = await fetch(`/api/community/${encodeURIComponent(problemId)}/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Could not submit feedback.');
  return data.problem;
}

export async function submitModerationFlag(
  problemId: string,
  payload: { targetType: 'problem' | 'feedback'; targetId: string; reason: string }
): Promise<ModerationReport> {
  const res = await fetch(`/api/community/${encodeURIComponent(problemId)}/flag`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Could not submit review flag.');
  return data.report;
}

export async function decideModeration(
  reportId: string,
  decision: 'approve' | 'remove'
): Promise<ModerationReport> {
  const res = await fetch(`/api/community/moderation/${encodeURIComponent(reportId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Could not update moderation item.');
  return data.report;
}
