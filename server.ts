import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import {
  AGENT_DEFINITIONS,
  PROBLEM_CATEGORIES,
  type AgentId,
  type ProblemCategory,
  type ProblemRecord,
  type ProjectLifecycleStatus,
} from './src/types/platform.ts';
import { createIdleAgents } from './server/demoData.ts';
import { resolveCountryGeo, SUPPORTED_COUNTRIES } from './server/geoLookup.ts';
import {
  isGeminiConfigured,
  retrySingleAgent,
  runDemoOrchestration,
  runLiveOrchestration,
} from './server/orchestrator.ts';
import {
  addFeedbackToProblem,
  addModerationReport,
  computePlatformStats,
  deleteProblem,
  getAllProblems,
  getModerationReports,
  getProblemById,
  loadDb,
  resolveModerationReport,
  updateLifecycleStatus,
  upsertProblem,
} from './server/store.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.set('trust proxy', 1);
app.use(express.json({ limit: '512kb' }));

// Baseline security headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// Simple sliding-window in-memory rate limiter for AI & write routes
const rateBuckets = new Map<string, number[]>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const list = (rateBuckets.get(key) ?? []).filter((t) => now - t < windowMs);
    if (list.length >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests in a short window. Please wait a moment and try again.',
      });
      return;
    }
    list.push(now);
    rateBuckets.set(key, list);
    next();
  };
}

function cleanText(input: string, maxLen = 2000): string {
  return input
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, maxLen);
}

const createProblemSchema = z.object({
  title: z.string().min(6).max(160),
  description: z.string().min(20).max(2500),
  country: z.string().min(2).max(100),
  category: z.enum(PROBLEM_CATEGORIES as [ProblemCategory, ...ProblemCategory[]]),
  affectedCommunity: z.string().min(3).max(240),
  supportingInfo: z.string().max(1500).optional(),
  isAnonymous: z.boolean().optional(),
});

const feedbackSchema = z.object({
  authorLabel: z.string().max(80).optional(),
  role: z.string().max(80).optional(),
  isAnonymous: z.boolean().optional(),
  message: z.string().min(6).max(1000),
});

const flagSchema = z.object({
  targetType: z.enum(['problem', 'feedback']),
  targetId: z.string().min(1).max(120),
  reason: z.string().min(6).max(400),
});

const statusSchema = z.object({
  status: z.enum([
    'Submitted',
    'Analyzing',
    'Pending Human Review',
    'Approved for Pilot',
    'Undergoing Validation',
    'Verified Outcome',
  ]),
});

const validAgentIds = new Set<string>(AGENT_DEFINITIONS.map((d) => d.id));

// Initialize DB on boot
loadDb();

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    storage: 'local-json-store',
    supportedCountries: SUPPORTED_COUNTRIES,
  });
});

app.get('/api/stats', (_req: Request, res: Response) => {
  res.json(computePlatformStats());
});

app.get('/api/problems', (req: Request, res: Response) => {
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const origin = typeof req.query.origin === 'string' ? req.query.origin : '';
  let items = getAllProblems();
  if (category && category !== 'All') {
    items = items.filter((p) => p.category === category);
  }
  if (origin === 'live') {
    items = items.filter((p) => !p.isDemoData);
  } else if (origin === 'demo') {
    items = items.filter((p) => p.isDemoData);
  }
  res.json({ problems: items });
});

app.get('/api/problems/:id', (req: Request, res: Response) => {
  const item = getProblemById(req.params.id);
  if (!item) {
    res.status(404).json({ error: 'Problem record not found.' });
    return;
  }
  res.json({ problem: item });
});

app.post('/api/problems', rateLimit(20, 60_000), (req: Request, res: Response) => {
  const parsed = createProblemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please check the submitted fields.',
      details: parsed.error.flatten(),
    });
    return;
  }

  const d = parsed.data;
  const geo = resolveCountryGeo(cleanText(d.country, 100));
  const now = new Date().toISOString();
  const id = `prob-${crypto.randomBytes(6).toString('hex')}`;

  const record: ProblemRecord = {
    id,
    title: cleanText(d.title, 160),
    description: cleanText(d.description, 2500),
    country: geo.country,
    countryCode: geo.countryCode,
    region: geo.region,
    coordinates: geo.coordinates,
    category: d.category,
    affectedCommunity: cleanText(d.affectedCommunity, 240),
    supportingInfo: d.supportingInfo ? cleanText(d.supportingInfo, 1500) : undefined,
    isAnonymous: Boolean(d.isAnonymous),
    isDemoData: false,
    dataOrigin: 'LIVE_AI',
    lifecycleStatus: 'Submitted',
    moderationStatus: 'Pending Human Review',
    createdAt: now,
    updatedAt: now,
    orchestratorPlan: null,
    agents: createIdleAgents('LIVE_AI'),
    solutions: [],
    selectedSolutionId: null,
    impactIndicators: [],
    feedback: [],
  };

  upsertProblem(record);
  res.status(201).json({ problem: record });
});

app.post('/api/problems/:id/analyze', rateLimit(6, 60_000), async (req: Request, res: Response) => {
  const problem = getProblemById(req.params.id);
  if (!problem) {
    res.status(404).json({ error: 'Problem record not found.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let closed = false;
  req.on('close', () => {
    closed = true;
  });

  const emit = (event: Record<string, unknown>) => {
    if (!closed) {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
  };

  try {
    await runLiveOrchestration(problem, (ev) => emit(ev as unknown as Record<string, unknown>));
  } catch (err) {
    emit({
      type: 'orchestrator_error',
      problemId: problem.id,
      error: err instanceof Error ? err.message : 'Orchestration failed unexpectedly.',
      timestamp: new Date().toISOString(),
    });
  } finally {
    if (!closed) {
      res.end();
    }
  }
});

app.post('/api/problems/:id/demo-analyze', rateLimit(12, 60_000), async (req: Request, res: Response) => {
  const problem = getProblemById(req.params.id);
  if (!problem) {
    res.status(404).json({ error: 'Problem record not found.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  let closed = false;
  req.on('close', () => {
    closed = true;
  });

  const emit = (event: Record<string, unknown>) => {
    if (!closed) {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
  };

  try {
    await runDemoOrchestration(problem, (ev) => emit(ev as unknown as Record<string, unknown>));
  } catch (err) {
    emit({
      type: 'orchestrator_error',
      problemId: problem.id,
      error: err instanceof Error ? err.message : 'Demo walkthrough failed.',
      timestamp: new Date().toISOString(),
    });
  } finally {
    if (!closed) {
      res.end();
    }
  }
});

app.post(
  '/api/problems/:id/agents/:agentId/retry',
  rateLimit(10, 60_000),
  async (req: Request, res: Response) => {
    const problem = getProblemById(req.params.id);
    if (!problem) {
      res.status(404).json({ error: 'Problem record not found.' });
      return;
    }
    const { agentId } = req.params;
    if (!validAgentIds.has(agentId)) {
      res.status(400).json({ error: 'Unknown agent identifier.' });
      return;
    }

    try {
      const updated = await retrySingleAgent(problem, agentId as AgentId);
      res.json({ problem: updated });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Agent retry failed.',
      });
    }
  }
);

app.patch('/api/problems/:id/solution', (req: Request, res: Response) => {
  const problem = getProblemById(req.params.id);
  if (!problem) {
    res.status(404).json({ error: 'Problem record not found.' });
    return;
  }
  const solutionId = typeof req.body?.solutionId === 'string' ? req.body.solutionId : '';
  const exists = problem.solutions.some((s) => s.id === solutionId);
  if (!exists) {
    res.status(400).json({ error: 'Solution concept does not exist on this problem.' });
    return;
  }
  problem.selectedSolutionId = solutionId;
  upsertProblem(problem);
  res.json({ problem });
});

app.patch('/api/problems/:id/status', (req: Request, res: Response) => {
  const parsed = statusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lifecycle status.' });
    return;
  }
  const updated = updateLifecycleStatus(req.params.id, parsed.data.status as ProjectLifecycleStatus);
  if (!updated) {
    res.status(404).json({ error: 'Problem record not found.' });
    return;
  }
  res.json({ problem: updated });
});

app.delete('/api/problems/:id', (req: Request, res: Response) => {
  if (req.params.id.startsWith('demo-')) {
    res.status(400).json({ error: 'Core demonstration challenges are preserved for judging.' });
    return;
  }
  const removed = deleteProblem(req.params.id);
  if (!removed) {
    res.status(404).json({ error: 'Problem record not found.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/map', (_req: Request, res: Response) => {
  const problems = getAllProblems();
  const points = problems.map((p) => ({
    id: p.id,
    title: p.title,
    country: p.country,
    countryCode: p.countryCode,
    region: p.region,
    coordinates: p.coordinates,
    category: p.category,
    lifecycleStatus: p.lifecycleStatus,
    isDemoData: p.isDemoData,
    dataOrigin: p.dataOrigin,
    solutionCount: p.solutions.length,
  }));
  res.json({ points });
});

app.get('/api/community', (_req: Request, res: Response) => {
  res.json({
    problems: getAllProblems(),
    moderationReports: getModerationReports(),
  });
});

app.post('/api/community/:problemId/feedback', rateLimit(20, 60_000), (req: Request, res: Response) => {
  const parsed = feedbackSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please write a clear note (at least 6 characters).' });
    return;
  }
  const isAnon = Boolean(parsed.data.isAnonymous);
  const item = {
    id: `fb-${crypto.randomBytes(5).toString('hex')}`,
    authorLabel: isAnon
      ? 'Anonymous Contributor'
      : cleanText(parsed.data.authorLabel || 'Community Member', 80),
    isAnonymous: isAnon,
    role: cleanText(parsed.data.role || 'Collaborator', 80),
    message: cleanText(parsed.data.message, 1000),
    createdAt: new Date().toISOString(),
    moderationStatus: 'Pending Review' as const,
  };
  const updated = addFeedbackToProblem(req.params.problemId, item);
  if (!updated) {
    res.status(404).json({ error: 'Problem record not found.' });
    return;
  }
  res.status(201).json({ problem: updated, feedback: item });
});

app.post('/api/community/:problemId/flag', rateLimit(15, 60_000), (req: Request, res: Response) => {
  const problem = getProblemById(req.params.problemId);
  if (!problem) {
    res.status(404).json({ error: 'Problem record not found.' });
    return;
  }
  const parsed = flagSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please describe the reason for review (at least 6 characters).' });
    return;
  }
  const report = addModerationReport({
    id: `mod-${crypto.randomBytes(5).toString('hex')}`,
    problemId: problem.id,
    problemTitle: problem.title,
    targetType: parsed.data.targetType,
    targetId: cleanText(parsed.data.targetId, 120),
    reason: cleanText(parsed.data.reason, 400),
    reportedAt: new Date().toISOString(),
    status: 'Open',
  });
  res.status(201).json({ report });
});

app.patch('/api/community/moderation/:reportId', (req: Request, res: Response) => {
  const decision =
    req.body?.decision === 'approve'
      ? 'Reviewed — Approved'
      : req.body?.decision === 'remove'
        ? 'Reviewed — Removed'
        : null;
  if (!decision) {
    res.status(400).json({ error: 'Decision must be "approve" or "remove".' });
    return;
  }
  const updated = resolveModerationReport(req.params.reportId, decision);
  if (!updated) {
    res.status(404).json({ error: 'Moderation report not found.' });
    return;
  }
  res.json({ report: updated });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found' });
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`World Solution AI listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start World Solution AI server:', err);
  process.exit(1);
});
