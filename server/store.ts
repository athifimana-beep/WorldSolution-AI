import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  CommunityFeedbackItem,
  ModerationReport,
  PlatformStats,
  ProblemRecord,
  ProjectLifecycleStatus,
} from '../src/types/platform.ts';
import { DEMO_MODERATION_REPORTS, DEMO_PROBLEMS } from './demoData.ts';

interface DatabaseSchema {
  version: number;
  updatedAt: string;
  problems: ProblemRecord[];
  moderationReports: ModerationReport[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'world-solution-db.json');

function ensureDbPathSafe(targetPath: string): void {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Unsafe database path resolution blocked.');
  }
}

function createInitialDb(): DatabaseSchema {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    problems: structuredClone(DEMO_PROBLEMS).map((p) => ({
      ...p,
      // Fix any accidental typo inside demo text safely
      implementationPlan: p.implementationPlan
        ? {
            ...p.implementationPlan,
            phases: p.implementationPlan.phases.map((ph) => ({
              ...ph,
              objectives: ph.objectives.map((obj) =>
                obj.replace('отключ/off', 'disabled/off')
              ),
            })),
          }
        : undefined,
    })),
    moderationReports: structuredClone(DEMO_MODERATION_REPORTS),
  };
}

let cachedDb: DatabaseSchema | null = null;

function persistDb(db: DatabaseSchema): void {
  ensureDbPathSafe(DB_PATH);
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  db.updatedAt = new Date().toISOString();
  const tmpPath = path.resolve(DATA_DIR, `world-solution-db.${crypto.randomBytes(6).toString('hex')}.tmp`);
  ensureDbPathSafe(tmpPath);
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
}

export function loadDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  ensureDbPathSafe(DB_PATH);
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (Array.isArray(parsed.problems) && Array.isArray(parsed.moderationReports)) {
        cachedDb = parsed;
        return cachedDb;
      }
    }
  } catch (err) {
    console.warn('Database read warning, initializing fresh store:', err instanceof Error ? err.message : err);
  }
  cachedDb = createInitialDb();
  persistDb(cachedDb);
  return cachedDb;
}

export function saveDb(db: DatabaseSchema): void {
  cachedDb = db;
  persistDb(db);
}

export function getAllProblems(): ProblemRecord[] {
  const db = loadDb();
  return [...db.problems].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getProblemById(id: string): ProblemRecord | undefined {
  const db = loadDb();
  return db.problems.find((p) => p.id === id);
}

export function upsertProblem(problem: ProblemRecord): ProblemRecord {
  const db = loadDb();
  problem.updatedAt = new Date().toISOString();
  const idx = db.problems.findIndex((p) => p.id === problem.id);
  if (idx >= 0) {
    db.problems[idx] = problem;
  } else {
    db.problems.unshift(problem);
  }
  saveDb(db);
  return problem;
}

export function deleteProblem(id: string): boolean {
  const db = loadDb();
  const before = db.problems.length;
  db.problems = db.problems.filter((p) => p.id !== id);
  db.moderationReports = db.moderationReports.filter((r) => r.problemId !== id);
  if (db.problems.length !== before) {
    saveDb(db);
    return true;
  }
  return false;
}

export function addFeedbackToProblem(
  problemId: string,
  feedback: CommunityFeedbackItem
): ProblemRecord | null {
  const db = loadDb();
  const problem = db.problems.find((p) => p.id === problemId);
  if (!problem) return null;
  problem.feedback.unshift(feedback);
  problem.updatedAt = new Date().toISOString();
  saveDb(db);
  return problem;
}

export function addModerationReport(report: ModerationReport): ModerationReport {
  const db = loadDb();
  db.moderationReports.unshift(report);
  const target = db.problems.find((p) => p.id === report.problemId);
  if (target && report.targetType === 'problem') {
    target.moderationStatus = 'Flagged';
    target.updatedAt = new Date().toISOString();
  }
  saveDb(db);
  return report;
}

export function getModerationReports(): ModerationReport[] {
  const db = loadDb();
  return [...db.moderationReports].sort((a, b) => b.reportedAt.localeCompare(a.reportedAt));
}

export function resolveModerationReport(
  reportId: string,
  decision: 'Reviewed — Approved' | 'Reviewed — Removed'
): ModerationReport | null {
  const db = loadDb();
  const report = db.moderationReports.find((r) => r.id === reportId);
  if (!report) return null;
  report.status = decision;

  const problem = db.problems.find((p) => p.id === report.problemId);
  if (problem) {
    if (report.targetType === 'problem') {
      problem.moderationStatus = decision === 'Reviewed — Approved' ? 'Approved' : 'Pending Human Review';
    } else if (report.targetType === 'feedback') {
      const fb = problem.feedback.find((f) => f.id === report.targetId);
      if (fb) {
        fb.moderationStatus = decision === 'Reviewed — Approved' ? 'Approved' : 'Flagged';
      }
    }
    problem.updatedAt = new Date().toISOString();
  }
  saveDb(db);
  return report;
}

export function updateLifecycleStatus(
  problemId: string,
  status: ProjectLifecycleStatus
): ProblemRecord | null {
  const db = loadDb();
  const problem = db.problems.find((p) => p.id === problemId);
  if (!problem) return null;
  problem.lifecycleStatus = status;
  problem.updatedAt = new Date().toISOString();
  saveDb(db);
  return problem;
}

export function computePlatformStats(): PlatformStats {
  const db = loadDb();
  const problems = db.problems;

  const liveProblems = problems.filter((p) => !p.isDemoData).length;
  const demoProblems = problems.filter((p) => p.isDemoData).length;
  const problemsAnalyzed = problems.filter((p) => p.orchestratorPlan !== null).length;
  const solutionsProposed = problems.reduce((sum, p) => sum + p.solutions.length, 0);
  const approvedForPilot = problems.filter((p) => p.lifecycleStatus === 'Approved for Pilot').length;
  const undergoingValidation = problems.filter((p) => p.lifecycleStatus === 'Undergoing Validation').length;
  const verifiedOutcomes = problems.filter((p) => p.lifecycleStatus === 'Verified Outcome').length;
  const openModerationReports = db.moderationReports.filter((r) => r.status === 'Open').length;

  const totalAgentRunsCompleted = problems.reduce((sum, p) => {
    const completed = Object.values(p.agents).filter(
      (a) => a.status === 'Completed' || a.status === 'Needs Verification'
    ).length;
    return sum + completed;
  }, 0);

  const catMap = new Map<string, number>();
  for (const p of problems) {
    catMap.set(p.category, (catMap.get(p.category) ?? 0) + 1);
  }
  const categoryBreakdown = Array.from(catMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  const lifecycleOrder: ProjectLifecycleStatus[] = [
    'Submitted',
    'Analyzing',
    'Pending Human Review',
    'Approved for Pilot',
    'Undergoing Validation',
    'Verified Outcome',
  ];
  const lifecycleBreakdown = lifecycleOrder.map((stage) => ({
    stage,
    count: problems.filter((p) => p.lifecycleStatus === stage).length,
  }));

  return {
    totalProblems: problems.length,
    liveProblems,
    demoProblems,
    problemsAnalyzed,
    solutionsProposed,
    approvedForPilot,
    undergoingValidation,
    verifiedOutcomes,
    openModerationReports,
    totalAgentRunsCompleted,
    categoryBreakdown,
    lifecycleBreakdown,
    isMixedDemoData: demoProblems > 0,
  };
}
