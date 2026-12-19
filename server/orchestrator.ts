import { GoogleGenAI } from '@google/genai';
import {
  AGENT_DEFINITIONS,
  type AgentId,
  type AgentRunRecord,
  type EthicsFlag,
  type EvidenceSource,
  type ImpactIndicator,
  type ImplementationPhase,
  type OrchestratorPlan,
  type OrchestratorSSEEvent,
  type ProblemRecord,
  type RootCauseEdge,
  type RootCauseNode,
  type SimulationMetricPoint,
  type SimulationScenario,
  type SolutionConcept,
} from '../src/types/platform.ts';
import { createIdleAgents } from './demoData.ts';
import { upsertProblem } from './store.ts';

const DEFAULT_MODEL = 'gemini-helium';

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 8 && key !== 'MY_GEMINI_API_KEY');
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured in the server environment. Configure it in Settings > Secrets, or run Demonstration Mode explicitly.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatGeminiError(err: unknown): { message: string; code: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('401') || raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
    return {
      code: 'API_KEY_ERROR',
      message: 'The server Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      code: 'RATE_LIMITED',
      message: 'Gemini API rate limit or quota was reached. Please wait a moment and retry the affected agent.',
    };
  }
  if (raw.includes('not configured')) {
    return {
      code: 'KEY_MISSING',
      message: raw,
    };
  }
  return {
    code: 'AGENT_ERROR',
    message: raw.length > 260 ? `${raw.slice(0, 260)}…` : raw,
  };
}

function safeJsonParse<T>(text: string | undefined, fallback: T): T {
  if (!text) return fallback;
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

async function callJsonAgent<T>(params: {
  ai: GoogleGenAI;
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
}): Promise<T> {
  const interaction = await params.ai.interactions.create({
    model: DEFAULT_MODEL,
    system_instruction: params.systemInstruction,
    input: params.prompt,
    store: false,
    generation_config: {
      thinking_level: params.thinkingLevel ?? 'low',
    },
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: params.schema,
    },
  });
  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('Model returned an empty structured response.');
  }
  return safeJsonParse<T>(text, null as unknown as T);
}

function problemBrief(problem: ProblemRecord): string {
  return [
    `TITLE: ${problem.title}`,
    `CATEGORY: ${problem.category}`,
    `LOCATION: ${problem.country} (${problem.region})`,
    `AFFECTED COMMUNITY: ${problem.affectedCommunity}`,
    `DESCRIPTION: ${problem.description}`,
    problem.supportingInfo ? `SUPPORTING INFO: ${problem.supportingInfo}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function extractGroundedCitations(interaction: unknown): EvidenceSource[] {
  const sources: EvidenceSource[] = [];
  const seen = new Set<string>();
  const steps = (interaction as { steps?: Array<Record<string, unknown>> })?.steps ?? [];
  for (const step of steps) {
    if (step?.type === 'model_output' && Array.isArray(step.content)) {
      for (const block of step.content as Array<Record<string, unknown>>) {
        if (block?.type === 'text' && Array.isArray(block.annotations)) {
          for (const ann of block.annotations as Array<Record<string, unknown>>) {
            if (ann?.type === 'url_citation' && typeof ann.url === 'string' && /^https?:\/\//i.test(ann.url)) {
              if (!seen.has(ann.url)) {
                seen.add(ann.url);
                sources.push({
                  title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : ann.url,
                  url: ann.url,
                  kind: 'SEARCH_GROUNDED',
                  summary: 'Retrieved via Gemini Google Search grounding during this analysis run.',
                });
              }
            }
          }
        }
      }
    }
  }
  return sources.slice(0, 8);
}

async function runOrchestratorPlanner(
  ai: GoogleGenAI,
  problem: ProblemRecord
): Promise<OrchestratorPlan> {
  const tools = [
    {
      type: 'function' as const,
      name: 'delegate_agent_tasks',
      description:
        'Assign concrete, problem-specific analysis tasks to the specialized World Solution AI agents and declare whether high-impact human safety verification is required.',
      parameters: {
        type: 'object',
        properties: {
          strategySummary: { type: 'string' },
          complexity: { type: 'string', enum: ['Moderate', 'Complex', 'High-Impact Critical'] },
          highImpactEscalation: { type: 'boolean' },
          escalationReason: { type: 'string' },
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                agentId: {
                  type: 'string',
                  enum: AGENT_DEFINITIONS.map((d) => d.id),
                },
                task: { type: 'string' },
              },
              required: ['agentId', 'task'],
            },
          },
        },
        required: ['strategySummary', 'complexity', 'highImpactEscalation', 'tasks'],
      },
    },
  ];

  const interaction = await ai.interactions.create({
    model: DEFAULT_MODEL,
    system_instruction:
      'You are the Central Autonomous Orchestrator of World Solution AI. Analyze the global problem and invoke delegate_agent_tasks with concrete, specific sub-tasks for all ten specialized agents (agent-01-discovery through agent-10-ethics). Flag highImpactEscalation=true for drinking water, healthcare, disaster/emergency response, legal/financial, or life-safety issues.',
    input: problemBrief(problem),
    tools,
    store: false,
    generation_config: { thinking_level: 'low' },
  });

  const fnCall = (interaction.steps ?? []).find(
    (s) => s.type === 'function_call' && s.name === 'delegate_agent_tasks'
  ) as { arguments?: Record<string, unknown> } | undefined;

  const args = (fnCall?.arguments ?? {}) as {
    strategySummary?: string;
    complexity?: 'Moderate' | 'Complex' | 'High-Impact Critical';
    highImpactEscalation?: boolean;
    escalationReason?: string;
    tasks?: Array<{ agentId: AgentId; task: string }>;
  };

  const delegatedMap = new Map<AgentId, string>();
  if (Array.isArray(args.tasks)) {
    for (const t of args.tasks) {
      if (t?.agentId && t?.task) {
        delegatedMap.set(t.agentId, String(t.task).slice(0, 400));
      }
    }
  }

  const delegatedTasks = AGENT_DEFINITIONS.map((def) => ({
    agentId: def.id,
    task:
      delegatedMap.get(def.id) ||
      `Analyze ${def.shortName.toLowerCase()} considerations for "${problem.title}" focusing on ${problem.affectedCommunity}.`,
  }));

  const highImpact =
    Boolean(args.highImpactEscalation) ||
    ['Water Security', 'Healthcare Access', 'Disaster Management'].includes(problem.category);

  return {
    strategySummary:
      args.strategySummary ||
      `Central Orchestrator assigned all ten agents across four phases to investigate "${problem.title}" with strict evidence separation and human safety review.`,
    complexity: args.complexity || (highImpact ? 'High-Impact Critical' : 'Complex'),
    selectedAgentIds: AGENT_DEFINITIONS.map((d) => d.id),
    delegatedTasks,
    highImpactEscalation: highImpact,
    escalationReason:
      args.escalationReason ||
      (highImpact
        ? 'High-impact domain affecting public health, safety, or essential resources. Human expert approval is required prior to field action.'
        : undefined),
    conflictsDetected: [],
    finalSynthesis: '',
    reasoningSummary: '',
    evidenceDisclosure:
      'Evidence Research Agent uses live Google Search grounding when available. All simulated figures are estimates and must not be treated as measured outcomes.',
    roadmapHeadline: 'Phased Pilot Validation Roadmap (Pending Final Synthesis)',
    dataOrigin: 'LIVE_AI',
    modelUsed: DEFAULT_MODEL,
    orchestratedAt: new Date().toISOString(),
  };
}

async function executeSingleAgent(
  ai: GoogleGenAI,
  problem: ProblemRecord,
  agentId: AgentId,
  assignedTask: string,
  priorContext: string
): Promise<{
  record: AgentRunRecord;
  problemPatch?: Partial<ProblemRecord>;
}> {
  const startedAt = new Date().toISOString();
  const startMs = Date.now();
  const baseBrief = problemBrief(problem);
  const fullInput = priorContext
    ? `${baseBrief}\n\nASSIGNED TASK: ${assignedTask}\n\nPRIOR AGENT FINDINGS:\n${priorContext.slice(0, 5000)}`
    : `${baseBrief}\n\nASSIGNED TASK: ${assignedTask}`;

  if (agentId === 'agent-01-discovery') {
    const out = await callJsonAgent<{
      summary: string;
      secondaryCategories: string[];
      vulnerabilityContext: string;
      relatedProblems: string[];
    }>({
      ai,
      systemInstruction:
        'You are Agent 01 — Global Discovery Agent. Frame the problem clearly, confirm category and social/geographic context, identify vulnerable groups, and detect related systemic problems. Never invent statistics.',
      prompt: fullInput,
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          secondaryCategories: { type: 'array', items: { type: 'string' } },
          vulnerabilityContext: { type: 'string' },
          relatedProblems: { type: 'array', items: { type: 'string' } },
        },
        required: ['summary', 'secondaryCategories', 'vulnerabilityContext', 'relatedProblems'],
      },
    });
    return {
      record: {
        agentId,
        status: 'Completed',
        assignedTask,
        summary: out.summary,
        structuredData: out,
        citations: [],
        startedAt,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startMs,
        dataOrigin: 'LIVE_AI',
      },
    };
  }

  if (agentId === 'agent-02-evidence') {
    // Use real Google Search grounding — NEVER combine JSON schema with unverified links!
    const interaction = await ai.interactions.create({
      model: DEFAULT_MODEL,
      system_instruction:
        'You are Agent 02 — Evidence Research Agent. Use Google Search to find real, authoritative scientific studies, UN/WHO/FAO/World Bank reports, or peer-reviewed evidence relevant to this global problem. STRICT RULE: NEVER invent paper titles, statistics, publication dates, or URLs. Clearly separate (A) Grounded Evidence found from search and (B) Unverified Assumptions requiring field measurement. Keep response crisp and structured under 320 words.',
      input: fullInput,
      tools: [{ type: 'google_search' }],
      store: false,
      generation_config: { thinking_level: 'low' },
    });
    const citations = extractGroundedCitations(interaction);
    const summaryText =
      interaction.output_text?.trim() ||
      'No grounded search summary returned. Treat local baselines as unverified until field evidence is collected.';
    return {
      record: {
        agentId,
        status: citations.length > 0 ? 'Completed' : 'Needs Verification',
        assignedTask,
        summary: summaryText,
        structuredData: {
          groundedSourcesCount: citations.length,
          searchGroundingActive: true,
        },
        citations,
        startedAt,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startMs,
        requiresHumanReview: citations.length === 0,
        dataOrigin: 'LIVE_AI',
      },
    };
  }

  if (agentId === 'agent-03-root-cause') {
    const out = await callJsonAgent<{
      summary: string;
      symptomsSummary: string[];
      rootCausesSummary: string[];
      nodes: RootCauseNode[];
      edges: RootCauseEdge[];
    }>({
      ai,
      systemInstruction:
        'You are Agent 03 — Root Cause Intelligence Agent. Separate visible symptoms from structural root causes and external drivers. Output 6-8 concise nodes and 6-8 directed causal edges with short node IDs (n1, n2, ...).',
      prompt: fullInput,
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          symptomsSummary: { type: 'array', items: { type: 'string' } },
          rootCausesSummary: { type: 'array', items: { type: 'string' } },
          nodes: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                label: { type: 'string' },
                type: { type: 'string', enum: ['symptom', 'direct_cause', 'structural_root', 'external_driver'] },
                description: { type: 'string' },
              },
              required: ['id', 'label', 'type', 'description'],
            },
          },
          edges: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                from: { type: 'string' },
                to: { type: 'string' },
                relationship: { type: 'string' },
              },
              required: ['from', 'to', 'relationship'],
            },
          },
        },
        required: ['summary', 'symptomsSummary', 'rootCausesSummary', 'nodes', 'edges'],
      },
    });
    return {
      record: {
        agentId,
        status: 'Completed',
        assignedTask,
        summary: out.summary,
        structuredData: {
          nodeCount: out.nodes?.length ?? 0,
          edgeCount: out.edges?.length ?? 0,
        },
        citations: [],
        startedAt,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startMs,
        dataOrigin: 'LIVE_AI',
      },
      problemPatch: {
        rootCauseGraph: {
          nodes: out.nodes ?? [],
          edges: out.edges ?? [],
          symptomsSummary: out.symptomsSummary ?? [],
          rootCausesSummary: out.rootCausesSummary ?? [],
        },
      },
    };
  }

  if (agentId === 'agent-04-innovation') {
    const out = await callJsonAgent<{
      summary: string;
      solutions: SolutionConcept[];
    }>({
      ai,
      systemInstruction:
        'You are Agent 04 — Innovation Generation Agent. Create EXACTLY 3 genuinely distinct solution concepts: (1) Low-Cost / Community, (2) Hybrid / Socio-Technical, and (3) Advanced / Technical. Be honest about cost ranges, difficulty, risks, and evidenceLevel — never claim a concept is scientifically proven unless established practice supports it.',
      prompt: fullInput,
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          solutions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                approachType: {
                  type: 'string',
                  enum: ['Low-Cost / Community', 'Hybrid / Socio-Technical', 'Advanced / Technical'],
                },
                description: { type: 'string' },
                innovationFactor: { type: 'string' },
                technicalRequirements: { type: 'array', items: { type: 'string' } },
                estimatedCostRange: { type: 'string' },
                costMidpointUsd: { type: 'number' },
                implementationDifficulty: { type: 'string', enum: ['Low', 'Moderate', 'High'] },
                potentialBenefits: { type: 'array', items: { type: 'string' } },
                risksAndLimitations: { type: 'array', items: { type: 'string' } },
                supportingEvidence: { type: 'string' },
                evidenceLevel: {
                  type: 'string',
                  enum: ['Established Practice', 'Emerging Evidence', 'Conceptual — Needs Testing'],
                },
                validationRequirements: { type: 'array', items: { type: 'string' } },
                timeframeMonths: { type: 'number' },
              },
              required: [
                'id',
                'name',
                'approachType',
                'description',
                'innovationFactor',
                'technicalRequirements',
                'estimatedCostRange',
                'costMidpointUsd',
                'implementationDifficulty',
                'potentialBenefits',
                'risksAndLimitations',
                'supportingEvidence',
                'evidenceLevel',
                'validationRequirements',
                'timeframeMonths',
              ],
            },
          },
        },
        required: ['summary', 'solutions'],
      },
      thinkingLevel: 'medium',
    });

    const sanitizedSolutions = (out.solutions ?? []).slice(0, 4).map((s, idx) => ({
      ...s,
      id: s.id || `sol-${idx + 1}`,
      costMidpointUsd: Number.isFinite(s.costMidpointUsd) ? Math.max(0, Math.round(s.costMidpointUsd)) : 15000,
      timeframeMonths: Number.isFinite(s.timeframeMonths) ? Math.max(1, Math.round(s.timeframeMonths)) : 12,
    }));

    return {
      record: {
        agentId,
        status: sanitizedSolutions.length >= 3 ? 'Completed' : 'Needs Verification',
        assignedTask,
        summary: out.summary,
        structuredData: { conceptsGenerated: sanitizedSolutions.length },
        citations: [],
        startedAt,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startMs,
        dataOrigin: 'LIVE_AI',
      },
      problemPatch: {
        solutions: sanitizedSolutions,
        selectedSolutionId: sanitizedSolutions[1]?.id || sanitizedSolutions[0]?.id || null,
      },
    };
  }

  if (agentId === 'agent-05-validation') {
    const out = await callJsonAgent<{
      summary: string;
      plausibilityNotes: string;
      technicalLimitations: string[];
      unsupportedAssumptions: string[];
      recommendedExperiments: string[];
      needsFieldVerification: boolean;
    }>({
      ai,
      systemInstruction:
        'You are Agent 05 — Scientific Validation Agent. Critically evaluate the proposed solutions for physical/engineering plausibility, unsupported assumptions, technical limitations, and specific controlled experiments needed before scaling.',
      prompt: fullInput,
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          plausibilityNotes: { type: 'string' },
          technicalLimitations: { type: 'array', items: { type: 'string' } },
          unsupportedAssumptions: { type: 'array', items: { type: 'string' } },
          recommendedExperiments: { type: 'array', items: { type: 'string' } },
          needsFieldVerification: { type: 'boolean' },
        },
        required: [
          'summary',
          'plausibilityNotes',
          'technicalLimitations',
          'unsupportedAssumptions',
          'recommendedExperiments',
          'needsFieldVerification',
        ],
      },
    });
    return {
      record: {
        agentId,
        status: out.needsFieldVerification ? 'Needs Verification' : 'Completed',
        assignedTask,
        summary: out.summary,
        structuredData: out,
        citations: [],
        startedAt,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startMs,
        requiresHumanReview: out.needsFieldVerification,
        dataOrigin: 'LIVE_AI',
      },
    };
  }

  if (agentId === 'agent-06-simulation') {
    const out = await callJsonAgent<{
      summary: string;
      label: string;
      metricLabel: string;
      metricUnit: string;
      scenarios: SimulationScenario[];
      timeline: SimulationMetricPoint[];
    }>({
      ai,
      systemInstruction:
        'You are Agent 06 — Solution Simulation Agent. Model illustrative Baseline vs Proposed vs Alternative scenarios with 6 timeline points (e.g. Q1–Q6 or Month 1–6). Clearly label all values as estimates, not real-world measurements. Use numeric values on a clean comparable scale (0–100 index or concrete unit).',
      prompt: fullInput,
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          label: { type: 'string' },
          metricLabel: { type: 'string' },
          metricUnit: { type: 'string' },
          scenarios: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', enum: ['baseline', 'proposed', 'alternative'] },
                label: { type: 'string' },
                summary: { type: 'string' },
                estimatedCostUsd: { type: 'string' },
                resourceRequirements: { type: 'array', items: { type: 'string' } },
                projectedOutcome: { type: 'string' },
                environmentalImplication: { type: 'string' },
                socialImpactSummary: { type: 'string' },
                keyRisks: { type: 'array', items: { type: 'string' } },
                estimatedReductionPct: { type: 'number' },
                estimatedTimeToEffectMonths: { type: 'number' },
                confidenceNote: { type: 'string' },
              },
              required: [
                'id',
                'label',
                'summary',
                'estimatedCostUsd',
                'resourceRequirements',
                'projectedOutcome',
                'environmentalImplication',
                'socialImpactSummary',
                'keyRisks',
                'estimatedReductionPct',
                'estimatedTimeToEffectMonths',
                'confidenceNote',
              ],
            },
          },
          timeline: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                period: { type: 'string' },
                baseline: { type: 'number' },
                proposed: { type: 'number' },
                alternative: { type: 'number' },
              },
              required: ['period', 'baseline', 'proposed', 'alternative'],
            },
          },
        },
        required: ['summary', 'label', 'metricLabel', 'metricUnit', 'scenarios', 'timeline'],
      },
    });
    return {
      record: {
        agentId,
        status: 'Completed',
        assignedTask,
        summary: out.summary,
        structuredData: { estimateOnly: true, scenariosCount: out.scenarios?.length ?? 0 },
        citations: [],
        startedAt,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startMs,
        dataOrigin: 'LIVE_AI',
      },
      problemPatch: {
        simulation: {
          label: out.label,
          metricLabel: out.metricLabel,
          metricUnit: out.metricUnit,
          disclaimer:
            'ALL SIMULATED VALUES ARE AI-MODELED ESTIMATES FOR COMPARISON — NOT MEASURED REAL-WORLD OUTCOMES.',
          scenarios: out.scenarios ?? [],
          timeline: out.timeline ?? [],
        },
      },
    };
  }

  if (agentId === 'agent-07-resources') {
    const out = await callJsonAgent<{
      summary: string;
      requiredResources: string[];
      estimatedCostBand: string;
      partnerTypes: string[];
      localAlternatives: string[];
    }>({
      ai,
      systemInstruction:
        'You are Agent 07 — Resource Intelligence Agent. Identify required materials, realistic cost ranges (labelled as estimates), partner archetypes (avoid inventing specific funding commitments), and locally available affordable alternatives.',
      prompt: fullInput,
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          requiredResources: { type: 'array', items: { type: 'string' } },
          estimatedCostBand: { type: 'string' },
          partnerTypes: { type: 'array', items: { type: 'string' } },
          localAlternatives: { type: 'array', items: { type: 'string' } },
        },
        required: ['summary', 'requiredResources', 'estimatedCostBand', 'partnerTypes', 'localAlternatives'],
      },
    });
    return {
      record: {
        agentId,
        status: 'Completed',
        assignedTask,
        summary: out.summary,
        structuredData: out,
        citations: [],
        startedAt,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startMs,
        dataOrigin: 'LIVE_AI',
      },
    };
  }

  if (agentId === 'agent-08-implementation') {
    const out = await callJsonAgent<{
      summary: string;
      pilotSiteNote: string;
      phases: ImplementationPhase[];
    }>({
      ai,
      systemInstruction:
        'You are Agent 08 — Implementation Planning Agent. Build a realistic 4-phase pilot implementation roadmap with stakeholders, durations, measurable objectives, and pilot milestones.',
      prompt: fullInput,
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          pilotSiteNote: { type: 'string' },
          phases: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                phase: { type: 'string' },
                title: { type: 'string' },
                duration: { type: 'string' },
                objectives: { type: 'array', items: { type: 'string' } },
                stakeholders: { type: 'array', items: { type: 'string' } },
                pilotMilestone: { type: 'string' },
              },
              required: ['phase', 'title', 'duration', 'objectives', 'stakeholders', 'pilotMilestone'],
            },
          },
        },
        required: ['summary', 'pilotSiteNote', 'phases'],
      },
    });
    return {
      record: {
        agentId,
        status: 'Completed',
        assignedTask,
        summary: out.summary,
        structuredData: { phaseCount: out.phases?.length ?? 0 },
        citations: [],
        startedAt,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startMs,
        dataOrigin: 'LIVE_AI',
      },
      problemPatch: {
        implementationPlan: {
          pilotSiteNote: out.pilotSiteNote,
          phases: out.phases ?? [],
        },
      },
    };
  }

  if (agentId === 'agent-09-impact') {
    const out = await callJsonAgent<{
      summary: string;
      indicators: Array<{
        indicator: string;
        baselineValue: string;
        targetEstimate: string;
        measurementMethod: string;
        frequency: string;
        dimension: 'Social' | 'Environmental' | 'Economic' | 'Resilience';
      }>;
    }>({
      ai,
      systemInstruction:
        'You are Agent 09 — Global Impact Intelligence Agent. Define 3-5 measurable KPIs, realistic monitoring methods, and frequency. Never claim outcomes have already been achieved.',
      prompt: fullInput,
      schema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          indicators: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                indicator: { type: 'string' },
                baselineValue: { type: 'string' },
                targetEstimate: { type: 'string' },
                measurementMethod: { type: 'string' },
                frequency: { type: 'string' },
                dimension: { type: 'string', enum: ['Social', 'Environmental', 'Economic', 'Resilience'] },
              },
              required: ['indicator', 'baselineValue', 'targetEstimate', 'measurementMethod', 'frequency', 'dimension'],
            },
          },
        },
        required: ['summary', 'indicators'],
      },
    });

    const formattedIndicators: ImpactIndicator[] = (out.indicators ?? []).map((item) => ({
      ...item,
      measuredOutcome: null,
    }));

    return {
      record: {
        agentId,
        status: 'Completed',
        assignedTask,
        summary: out.summary,
        structuredData: { kpiCount: formattedIndicators.length, verifiedOutcomes: 0 },
        citations: [],
        startedAt,
        completedAt: new Date().toISOString(),
        durationMs: Date.now() - startMs,
        dataOrigin: 'LIVE_AI',
      },
      problemPatch: {
        impactIndicators: formattedIndicators,
      },
    };
  }

  // agent-10-ethics
  const out = await callJsonAgent<{
    summary: string;
    overallRiskLevel: 'Low' | 'Moderate' | 'High';
    humanVerificationRequired: boolean;
    decisionRationale: string;
    privacyGuidance: string;
    flags: EthicsFlag[];
  }>({
    ai,
    systemInstruction:
      'You are Agent 10 — Ethics, Trust and Safety Agent. Audit proposed solutions for physical harm, bias, equity, privacy, dual-use risks, and over-reliance on AI. ALWAYS mandate humanVerificationRequired=true for medical, water safety, legal, financial, or emergency-response decisions.',
    prompt: fullInput,
    schema: {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        overallRiskLevel: { type: 'string', enum: ['Low', 'Moderate', 'High'] },
        humanVerificationRequired: { type: 'boolean' },
        decisionRationale: { type: 'string' },
        privacyGuidance: { type: 'string' },
        flags: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              area: {
                type: 'string',
                enum: ['Safety', 'Privacy', 'Equity', 'Dual-Use', 'Governance', 'Evidence Integrity'],
              },
              severity: { type: 'string', enum: ['Low', 'Moderate', 'High'] },
              concern: { type: 'string' },
              mitigation: { type: 'string' },
            },
            required: ['area', 'severity', 'concern', 'mitigation'],
          },
        },
      },
      required: ['summary', 'overallRiskLevel', 'humanVerificationRequired', 'decisionRationale', 'privacyGuidance', 'flags'],
    },
  });

  return {
    record: {
      agentId,
      status: out.humanVerificationRequired || out.overallRiskLevel === 'High' ? 'Needs Verification' : 'Completed',
      assignedTask,
      summary: out.summary,
      structuredData: {
        overallRiskLevel: out.overallRiskLevel,
        humanVerificationRequired: out.humanVerificationRequired,
        flagsCount: out.flags?.length ?? 0,
      },
      citations: [],
      startedAt,
      completedAt: new Date().toISOString(),
      durationMs: Date.now() - startMs,
      requiresHumanReview: out.humanVerificationRequired,
      dataOrigin: 'LIVE_AI',
    },
    problemPatch: {
      ethicsReview: {
        overallRiskLevel: out.overallRiskLevel,
        humanVerificationRequired: out.humanVerificationRequired,
        decisionRationale: out.decisionRationale,
        privacyGuidance: out.privacyGuidance,
        flags: out.flags ?? [],
      },
    },
  };
}

function buildContextSummary(problem: ProblemRecord, ids: AgentId[]): string {
  return ids
    .map((id) => {
      const a = problem.agents[id];
      if (!a || !a.summary) return '';
      return `[${id} — ${a.status}]: ${a.summary.slice(0, 650)}`;
    })
    .filter(Boolean)
    .join('\n');
}

async function runFinalSynthesis(
  ai: GoogleGenAI,
  problem: ProblemRecord,
  plan: OrchestratorPlan
): Promise<OrchestratorPlan> {
  const allSummaries = buildContextSummary(
    problem,
    AGENT_DEFINITIONS.map((d) => d.id)
  );
  const out = await callJsonAgent<{
    conflictsDetected: string[];
    finalSynthesis: string;
    reasoningSummary: string;
    evidenceDisclosure: string;
    roadmapHeadline: string;
  }>({
    ai,
    systemInstruction:
      'You are the Central Autonomous Orchestrator synthesizing reports from all 10 specialized agents. Identify genuine trade-offs or conflicts between agent recommendations (e.g. cost vs durability, speed vs verification), provide an honest executive synthesis for human review, and summarize the reasoning chain.',
    prompt: `${problemBrief(problem)}\n\nAGENT OUTPUTS:\n${allSummaries}`,
    schema: {
      type: 'object',
      properties: {
        conflictsDetected: { type: 'array', items: { type: 'string' } },
        finalSynthesis: { type: 'string' },
        reasoningSummary: { type: 'string' },
        evidenceDisclosure: { type: 'string' },
        roadmapHeadline: { type: 'string' },
      },
      required: ['conflictsDetected', 'finalSynthesis', 'reasoningSummary', 'evidenceDisclosure', 'roadmapHeadline'],
    },
    thinkingLevel: 'medium',
  });

  return {
    ...plan,
    conflictsDetected: out.conflictsDetected ?? [],
    finalSynthesis: out.finalSynthesis,
    reasoningSummary: out.reasoningSummary,
    evidenceDisclosure: out.evidenceDisclosure,
    roadmapHeadline: out.roadmapHeadline,
    orchestratedAt: new Date().toISOString(),
  };
}

export async function runLiveOrchestration(
  problem: ProblemRecord,
  emit: (event: OrchestratorSSEEvent) => void
): Promise<ProblemRecord> {
  const ai = getGeminiClient();
  const working: ProblemRecord = structuredClone(problem);
  working.isDemoData = false;
  working.dataOrigin = 'LIVE_AI';
  working.lifecycleStatus = 'Analyzing';
  working.agents = createIdleAgents('LIVE_AI');
  upsertProblem(working);

  emit({
    type: 'orchestrator_start',
    problemId: working.id,
    message: 'Central Autonomous Orchestrator initialized. Analyzing problem scope and delegating agent tasks via Gemini function calling.',
    timestamp: new Date().toISOString(),
  });

  let plan: OrchestratorPlan;
  try {
    plan = await runOrchestratorPlanner(ai, working);
  } catch (err) {
    const info = formatGeminiError(err);
    working.lifecycleStatus = 'Submitted';
    upsertProblem(working);
    emit({
      type: 'orchestrator_error',
      problemId: working.id,
      error: info.message,
      code: info.code,
      timestamp: new Date().toISOString(),
    });
    throw new Error(info.message);
  }

  working.orchestratorPlan = plan;
  for (const dt of plan.delegatedTasks) {
    if (working.agents[dt.agentId]) {
      working.agents[dt.agentId].assignedTask = dt.task;
    }
  }
  upsertProblem(working);

  emit({
    type: 'orchestrator_plan',
    problemId: working.id,
    plan,
    message: `Orchestrator delegated tasks to ${plan.delegatedTasks.length} agents (${plan.complexity} scope).`,
    timestamp: new Date().toISOString(),
  });

  const taskMap = new Map(plan.delegatedTasks.map((t) => [t.agentId, t.task]));

  const runBatch = async (ids: AgentId[], priorIds: AgentId[]) => {
    const priorContext = buildContextSummary(working, priorIds);
    await Promise.all(
      ids.map(async (agentId) => {
        const assignedTask = taskMap.get(agentId) || `Run ${agentId}`;
        working.agents[agentId] = {
          ...working.agents[agentId],
          status: 'Working',
          assignedTask,
          startedAt: new Date().toISOString(),
          error: undefined,
        };
        emit({
          type: 'agent_status',
          problemId: working.id,
          agentId,
          status: 'Working',
          agent: working.agents[agentId],
          timestamp: new Date().toISOString(),
        });

        try {
          const result = await executeSingleAgent(ai, working, agentId, assignedTask, priorContext);
          working.agents[agentId] = result.record;
          if (result.problemPatch) {
            Object.assign(working, result.problemPatch);
          }
        } catch (err) {
          const info = formatGeminiError(err);
          working.agents[agentId] = {
            ...working.agents[agentId],
            status: 'Failed',
            error: info.message,
            completedAt: new Date().toISOString(),
          };
        }

        upsertProblem(working);
        emit({
          type: 'agent_status',
          problemId: working.id,
          agentId,
          status: working.agents[agentId].status,
          agent: working.agents[agentId],
          timestamp: new Date().toISOString(),
        });
      })
    );
  };

  // True multi-phase dependent execution!
  const phase1: AgentId[] = ['agent-01-discovery', 'agent-02-evidence', 'agent-03-root-cause'];
  await runBatch(phase1, []);

  const phase2: AgentId[] = ['agent-04-innovation', 'agent-05-validation'];
  await runBatch(phase2, phase1);

  const phase3: AgentId[] = [
    'agent-06-simulation',
    'agent-07-resources',
    'agent-08-implementation',
    'agent-09-impact',
  ];
  await runBatch(phase3, [...phase1, ...phase2]);

  const phase4: AgentId[] = ['agent-10-ethics'];
  await runBatch(phase4, [...phase1, ...phase2, ...phase3]);

  // Final Orchestrator Conflict Detection & Synthesis
  emit({
    type: 'orchestrator_synthesis',
    problemId: working.id,
    message: 'Synthesizing ten agent outputs, detecting cross-agent trade-offs, and preparing roadmap for human review.',
    timestamp: new Date().toISOString(),
  });

  try {
    working.orchestratorPlan = await runFinalSynthesis(ai, working, plan);
  } catch (err) {
    const info = formatGeminiError(err);
    working.orchestratorPlan = {
      ...plan,
      finalSynthesis: `All delegated agents completed or reported individual statuses. Final synthesis encountered an API error: ${info.message}`,
      reasoningSummary: 'Individual agent outputs are preserved below for direct inspection and retry.',
    };
  }

  working.lifecycleStatus = 'Pending Human Review';
  upsertProblem(working);

  emit({
    type: 'orchestrator_complete',
    problemId: working.id,
    problem: working,
    message: 'Multi-agent orchestration finished. Results ready for human review.',
    timestamp: new Date().toISOString(),
  });

  return working;
}

export async function retrySingleAgent(
  problem: ProblemRecord,
  agentId: AgentId
): Promise<ProblemRecord> {
  const ai = getGeminiClient();
  const working = structuredClone(problem);
  const assignedTask =
    working.orchestratorPlan?.delegatedTasks.find((t) => t.agentId === agentId)?.task ||
    working.agents[agentId]?.assignedTask ||
    `Retry analysis for ${agentId}`;

  const priorIds = AGENT_DEFINITIONS.filter((d) => d.id !== agentId).map((d) => d.id);
  const priorContext = buildContextSummary(working, priorIds);

  const result = await executeSingleAgent(ai, working, agentId, assignedTask, priorContext);
  working.agents[agentId] = result.record;
  if (result.problemPatch) {
    Object.assign(working, result.problemPatch);
  }
  upsertProblem(working);
  return working;
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function runDemoOrchestration(
  problem: ProblemRecord,
  emit: (event: OrchestratorSSEEvent) => void
): Promise<ProblemRecord> {
  const working = structuredClone(problem);
  working.isDemoData = true;
  working.dataOrigin = 'DEMONSTRATION';
  working.lifecycleStatus = 'Analyzing';
  working.agents = createIdleAgents('DEMONSTRATION');
  upsertProblem(working);

  emit({
    type: 'orchestrator_start',
    problemId: working.id,
    message: 'DEMONSTRATION DATA — NOT LIVE AI GENERATED. Running deterministic 10-agent walkthrough.',
    timestamp: new Date().toISOString(),
  });

  await delay(300);

  const plan: OrchestratorPlan = {
    strategySummary:
      'DEMONSTRATION DATA — NOT LIVE AI GENERATED. Deterministic orchestration preview illustrating task delegation across all 10 specialized agents.',
    complexity: 'Complex',
    selectedAgentIds: AGENT_DEFINITIONS.map((a) => a.id),
    delegatedTasks: AGENT_DEFINITIONS.map((a) => ({
      agentId: a.id,
      task: `[DEMO] Analyze ${a.shortName.toLowerCase()} factors for "${working.title}".`,
    })),
    highImpactEscalation: ['Water Security', 'Healthcare Access', 'Disaster Management'].includes(working.category),
    escalationReason:
      'Demonstration mode always enforces human verification gates for community-facing recommendations.',
    conflictsDetected: [
      'DEMO CONFLICT: Lower upfront cost reduces financial risk but narrows durability and technical performance; balanced pilot validation is recommended.',
    ],
    finalSynthesis: `DEMONSTRATION DATA — NOT LIVE AI GENERATED. This deterministic preview demonstrates how World Solution AI structures "${working.title}" into root-cause systems, three distinct solution pathways, comparative estimates, implementation phases, and human-oversight gates. Configure GEMINI_API_KEY in Settings > Secrets to run live multi-agent Gemini orchestration.`,
    reasoningSummary:
      'Deterministic offline demonstration workflow. Zero external search calls were performed and no live statistics were fabricated.',
    evidenceDisclosure: 'DEMONSTRATION DATA — NOT LIVE AI GENERATED. No live web search or model call executed.',
    roadmapHeadline: 'Demonstration Pilot Roadmap (Requires Human Review)',
    dataOrigin: 'DEMONSTRATION',
    modelUsed: 'deterministic-demo',
    orchestratedAt: new Date().toISOString(),
  };

  working.orchestratorPlan = plan;
  emit({
    type: 'orchestrator_plan',
    problemId: working.id,
    plan,
    message: 'DEMONSTRATION MODE: Task delegation preview generated.',
    timestamp: new Date().toISOString(),
  });

  for (const def of AGENT_DEFINITIONS) {
    working.agents[def.id] = {
      ...working.agents[def.id],
      status: 'Working',
      assignedTask: `[DEMO] ${def.role} for "${working.title}".`,
      startedAt: new Date().toISOString(),
      dataOrigin: 'DEMONSTRATION',
    };
    emit({
      type: 'agent_status',
      problemId: working.id,
      agentId: def.id,
      status: 'Working',
      agent: working.agents[def.id],
      timestamp: new Date().toISOString(),
    });
    await delay(140);

    const isGate = def.id === 'agent-02-evidence' || def.id === 'agent-10-ethics';
    working.agents[def.id] = {
      agentId: def.id,
      status: isGate ? 'Needs Verification' : 'Completed',
      assignedTask: `[DEMO] ${def.role}`,
      summary: `DEMONSTRATION DATA — NOT LIVE AI GENERATED. Deterministic preview output for ${def.name} on "${working.title}" (${working.country}). Run Live AI Orchestration with a configured Gemini key for real analysis.`,
      structuredData: { demoMode: true, phase: def.phase },
      citations: [],
      completedAt: new Date().toISOString(),
      durationMs: 140,
      requiresHumanReview: isGate,
      dataOrigin: 'DEMONSTRATION',
    };
    emit({
      type: 'agent_status',
      problemId: working.id,
      agentId: def.id,
      status: working.agents[def.id].status,
      agent: working.agents[def.id],
      timestamp: new Date().toISOString(),
    });
  }

  working.rootCauseGraph = {
    symptomsSummary: [`Visible local strain tied to ${working.title}`],
    rootCausesSummary: [
      'Infrastructure or resource continuity gap (demo placeholder)',
      'Maintenance financing and governance constraints (demo placeholder)',
    ],
    nodes: [
      { id: 'dm1', label: 'Visible Community Impact', type: 'symptom', description: 'DEMO NODE: Immediate reported challenge.' },
      { id: 'dm2', label: 'Service Reliability Gap', type: 'direct_cause', description: 'DEMO NODE: Direct operational bottleneck.' },
      { id: 'dm3', label: 'Resource & Financing Constraint', type: 'structural_root', description: 'DEMO NODE: Underlying structural barrier.' },
      { id: 'dm4', label: 'External Climate / Market Stress', type: 'external_driver', description: 'DEMO NODE: External volatility.' },
    ],
    edges: [
      { from: 'dm3', to: 'dm2', relationship: 'limits capacity' },
      { from: 'dm4', to: 'dm2', relationship: 'adds shock' },
      { from: 'dm2', to: 'dm1', relationship: 'produces impact' },
    ],
  };

  working.solutions = [
    {
      id: 'demo-sol-1',
      name: 'Low-Cost Community Readiness Approach (Demo)',
      approachType: 'Low-Cost / Community',
      description: `DEMONSTRATION CONCEPT for "${working.title}" emphasizing local materials, peer training, and minimal recurring cost.`,
      innovationFactor: 'Low barrier to pilot using locally serviceable practices.',
      technicalRequirements: ['Community workshop', 'Local materials inventory'],
      estimatedCostRange: '$4,000 – $9,000 USD (demo estimate)',
      costMidpointUsd: 6500,
      implementationDifficulty: 'Low',
      potentialBenefits: ['Fastest pilot startup', 'Minimal external dependency'],
      risksAndLimitations: ['Lower ceiling under extreme demand'],
      supportingEvidence: 'DEMONSTRATION DATA — Not linked to live evidence search.',
      evidenceLevel: 'Conceptual — Needs Testing',
      validationRequirements: ['Local baseline survey & human review'],
      timeframeMonths: 6,
    },
    {
      id: 'demo-sol-2',
      name: 'Hybrid Socio-Technical Pilot Hub (Demo)',
      approachType: 'Hybrid / Socio-Technical',
      description: `DEMONSTRATION CONCEPT pairing modular appropriate technology with local cooperative stewardship.`,
      innovationFactor: 'Balances affordability, maintainability, and measurable tracking.',
      technicalRequirements: ['Modular field hardware', 'Local operator training', 'Maintenance reserve'],
      estimatedCostRange: '$15,000 – $28,000 USD (demo estimate)',
      costMidpointUsd: 21500,
      implementationDifficulty: 'Moderate',
      potentialBenefits: ['Balanced durability and cost', 'Clear pilot learning loop'],
      risksAndLimitations: ['Requires sustained governance accountability'],
      supportingEvidence: 'DEMONSTRATION DATA — Not linked to live evidence search.',
      evidenceLevel: 'Conceptual — Needs Testing',
      validationRequirements: ['90-day controlled pilot & independent audit'],
      timeframeMonths: 10,
    },
    {
      id: 'demo-sol-3',
      name: 'Advanced Instrumented System (Demo)',
      approachType: 'Advanced / Technical',
      description: `DEMONSTRATION CONCEPT utilizing automated monitoring and scalable infrastructure networks.`,
      innovationFactor: 'High analytical visibility when institutional support exists.',
      technicalRequirements: ['Sensor telemetry', 'Specialist maintenance SLA'],
      estimatedCostRange: '$45,000 – $85,000 USD (demo estimate)',
      costMidpointUsd: 65000,
      implementationDifficulty: 'High',
      potentialBenefits: ['High throughput and telemetry fidelity'],
      risksAndLimitations: ['High capital cost and vendor lock-in risk'],
      supportingEvidence: 'DEMONSTRATION DATA — Not linked to live evidence search.',
      evidenceLevel: 'Conceptual — Needs Testing',
      validationRequirements: ['Total cost of ownership stress test'],
      timeframeMonths: 15,
    },
  ];
  working.selectedSolutionId = 'demo-sol-2';

  working.simulation = {
    label: 'DEMONSTRATION Scenario Estimate — Not Real-World Data',
    metricLabel: 'Illustrative Problem Severity Index (Baseline = 100)',
    metricUnit: 'index pts',
    disclaimer: 'DEMONSTRATION DATA — NOT LIVE AI GENERATED. All values are illustrative placeholders.',
    scenarios: [
      {
        id: 'baseline',
        label: 'Baseline (No Intervention)',
        summary: 'Current trajectory continues unchanged.',
        estimatedCostUsd: 'Status quo recurring loss',
        resourceRequirements: ['Existing community coping'],
        projectedOutcome: 'Modeled index remains near 100.',
        environmentalImplication: 'Unchanged footprint.',
        socialImpactSummary: 'Vulnerability persists.',
        keyRisks: ['Shock amplification'],
        estimatedReductionPct: 0,
        estimatedTimeToEffectMonths: 0,
        confidenceNote: 'Demonstration placeholder only.',
      },
      {
        id: 'proposed',
        label: 'Proposed: Hybrid Pilot Hub',
        summary: 'Demo socio-technical pilot with local maintenance.',
        estimatedCostUsd: '$15,000 – $28,000 (demo estimate)',
        resourceRequirements: ['Modular kit', 'Trained local stewards'],
        projectedOutcome: 'Illustrative ~45% reduction (not measured).',
        environmentalImplication: 'Low-energy modular footprint.',
        socialImpactSummary: 'Improved predictability for affected community.',
        keyRisks: ['Governance gap'],
        estimatedReductionPct: 45,
        estimatedTimeToEffectMonths: 8,
        confidenceNote: 'Demonstration placeholder only.',
      },
      {
        id: 'alternative',
        label: 'Alternative: Low-Cost Community Path',
        summary: 'Zero-hardware/low-cost local approach.',
        estimatedCostUsd: '$4,000 – $9,000 (demo estimate)',
        resourceRequirements: ['Local labor & materials'],
        projectedOutcome: 'Illustrative ~25% reduction (not measured).',
        environmentalImplication: 'Minimal material demand.',
        socialImpactSummary: 'Rapid inclusive adoption.',
        keyRisks: ['Capacity ceiling'],
        estimatedReductionPct: 25,
        estimatedTimeToEffectMonths: 5,
        confidenceNote: 'Demonstration placeholder only.',
      },
    ],
    timeline: [
      { period: 'M1', baseline: 100, proposed: 96, alternative: 94 },
      { period: 'M3', baseline: 100, proposed: 80, alternative: 84 },
      { period: 'M6', baseline: 100, proposed: 62, alternative: 76 },
      { period: 'M9', baseline: 100, proposed: 55, alternative: 74 },
      { period: 'M12', baseline: 100, proposed: 54, alternative: 75 },
    ],
  };

  working.implementationPlan = {
    pilotSiteNote: 'DEMONSTRATION ROADMAP — Customize with local experts before deployment.',
    phases: [
      {
        phase: 'Phase 1',
        title: 'Baseline & Safety Scoping',
        duration: 'Months 1–2',
        objectives: ['Collect anonymized baseline observations', 'Confirm human authority approvals'],
        stakeholders: ['Community members', 'Local experts'],
        pilotMilestone: 'Approved scoping checklist.',
      },
      {
        phase: 'Phase 2',
        title: 'Single-Site Pilot Setup',
        duration: 'Months 3–6',
        objectives: ['Deploy modular option', 'Train local maintenance stewards'],
        stakeholders: ['Pilot team', 'Local partners'],
        pilotMilestone: 'Commissioned pilot readiness check.',
      },
      {
        phase: 'Phase 3',
        title: 'Independent Monitoring & Review',
        duration: 'Months 7–10',
        objectives: ['Measure KPIs independently', 'Publish honest lessons learned'],
        stakeholders: ['Independent reviewer', 'Community committee'],
        pilotMilestone: 'Verified pilot evaluation report.',
      },
    ],
  };

  working.impactIndicators = [
    {
      indicator: 'Baseline Service Continuity (Demo KPI)',
      baselineValue: 'Field baseline required',
      targetEstimate: 'To be calibrated after Phase 1',
      measuredOutcome: null,
      measurementMethod: 'Independent periodic audit',
      frequency: 'Monthly',
      dimension: 'Resilience',
    },
  ];

  working.ethicsReview = {
    overallRiskLevel: 'Moderate',
    humanVerificationRequired: true,
    decisionRationale:
      'DEMONSTRATION DATA — Human expert review is mandatory before translating any AI-assisted recommendation into real-world policy, health, safety, or infrastructure action.',
    privacyGuidance: 'Collect aggregate community metrics only; omit personally identifiable information.',
    flags: [
      {
        area: 'Evidence Integrity',
        severity: 'High',
        concern: 'This run used deterministic demonstration data, not live AI or search grounding.',
        mitigation: 'Re-run with Live AI Orchestration and verify primary field data independently.',
      },
    ],
  };

  working.lifecycleStatus = 'Pending Human Review';
  upsertProblem(working);

  emit({
    type: 'orchestrator_complete',
    problemId: working.id,
    problem: working,
    message: 'DEMONSTRATION DATA — NOT LIVE AI GENERATED. Walkthrough complete.',
    timestamp: new Date().toISOString(),
  });

  return working;
}
